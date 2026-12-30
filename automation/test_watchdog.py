"""Offline wall-clock stall recovery: no real app-server, models, or GitHub."""
import json
import unittest
from unittest.mock import Mock, patch

import auto_coding as m
import test_team as fixtures
FakeRPC, event, collab = fixtures.FakeRPC, fixtures.event, fixtures.collab


class Clock:
    wall = 10000
    mono = 100
    def advance(self, wall, mono=1):
        self.wall += wall
        self.mono += mono


class ScriptRPC(FakeRPC):
    def __init__(self, clock, script):
        super().__init__()
        self.clock, self.script = clock, list(script)
        self.closed = False
    def receive(self):
        if not self.script:
            raise AssertionError('Unexpected receive after scripted outcome')
        wall, mono, result = self.script.pop(0)
        self.clock.advance(wall, mono)
        if isinstance(result, BaseException):
            raise result
        return result
    def close(self):
        self.closed = True


class WatchdogClockTests(unittest.TestCase):
    def test_validated_configuration(self):
        for value in [None, False, 0, -1, '1800', float('nan'), float('inf')]:
            self.assertEqual(m.protocol_idle_timeout({'protocol_idle_timeout_seconds': value}), 1800)
        self.assertEqual(m.protocol_idle_timeout({'protocol_idle_timeout_seconds': 60}), 60)

    def test_sleep_counts_and_rollback_preserves_idle_without_false_expiry(self):
        clock=Clock()
        with patch.object(m.time, 'time', side_effect=lambda:clock.wall), patch.object(m.time, 'monotonic', side_effect=lambda:clock.mono):
            watchdog=m.ProtocolWatchdog(1800)
            clock.advance(100,100);watchdog.check()
            clock.advance(-3600,1);watchdog.check()
            clock.advance(1600,1600);watchdog.check()
            clock.advance(101,101)
            with self.assertRaises(m.TurnFailure):watchdog.check()
            watchdog.progress()
            clock.advance(1801,1)  # macOS suspended monotonic, but real time elapsed
            with self.assertRaises(m.TurnFailure):watchdog.check()


class RunnerWatchdogTests(unittest.TestCase):
    setUp = fixtures.RunnerProtocolTests.setUp
    root_completion = fixtures.RunnerProtocolTests.root_completion

    def clocked(self, script):
        clock=Clock()
        rpc=ScriptRPC(clock, script)
        self.runner.rpc=rpc
        self.runner.server=lambda:rpc
        self.runner.state.update(phase='plan',cycle=0)
        self.runner.github=Mock()
        self.runner.step=lambda:self.runner.agent('plan', {})
        self.clock_patch=patch.object(m.time,'time',side_effect=lambda:clock.wall)
        self.mono_patch=patch.object(m.time,'monotonic',side_effect=lambda:clock.mono)
        self.clock_patch.start();self.mono_patch.start()
        self.addCleanup(self.clock_patch.stop);self.addCleanup(self.mono_patch.stop)
        return clock,rpc

    def test_wall_stall_preserves_active_interrupts_and_closes_connection_with_backoff(self):
        clock,rpc=self.clocked([
            (0,0,collab(model='gpt-6.2-sol')),
            (0,0,event('turn/started',threadId='sol-id',turn={'id':'s-turn','status':'inProgress'})),
            (1801,1,None),
        ])
        self.runner.run(once=True)
        self.assertEqual(self.runner.state['status'],'waiting:retry')
        self.assertIsNotNone(self.runner.state['active'])
        self.assertEqual(self.runner.state['active']['thread_id'],'root')
        self.assertEqual(self.runner.state['active']['protocol_idle_timeout_seconds'],1800)
        self.assertGreater(self.runner.state['next_run_at'],clock.wall)
        self.assertEqual({r['params']['threadId'] for r in rpc.sent},{'root','sol-id'})
        self.assertTrue(rpc.closed);self.assertIsNone(self.runner.rpc)
        self.runner.checkpoint.assert_called()
        self.assertFalse((self.runner.runtime/'runs/existing/result.json').exists())

    def test_reconnecting_errors_do_not_immediately_fail_or_keep_stalled_turn_alive(self):
        retry=event('error',threadId='root',turnId='root-turn',willRetry=True,error={'message':'stream disconnected Bearer secret123'})
        clock,rpc=self.clocked([(60,1,retry),(60,1,retry),(61,1,None)])
        self.runner.run(once=True)
        self.assertEqual(self.runner.state['status'],'waiting:retry')
        active=self.runner.state['active']
        self.assertEqual(active['last_progress_at'],10000)
        self.assertEqual(active['last_event_at'],active['last_transport_error']['at'])
        self.assertTrue(active['last_transport_error']['will_retry'])
        self.assertNotIn('secret123',json.dumps(active))
        self.assertEqual(len(rpc.script),0)
        self.assertEqual(self.runner.state['retry_cause'], 'first_response')
        self.assertTrue(rpc.closed)

    def test_start_notifications_and_user_echo_do_not_count_as_model_response(self):
        _,rpc=self.clocked([(1,1,event('turn/started', threadId='root', turn={'id':'root-turn'})),
                            (110,2,event('item/completed', threadId='root', item={'type':'userMessage'})),
                            (70,2,None)])
        self.runner.run(once=True)
        self.assertEqual(self.runner.state['retry_cause'], 'first_response')
        self.assertTrue(self.runner.state['active']['awaiting_response'])
        self.assertTrue(rpc.closed)

    def test_sleep_during_execution_does_not_discard_work_on_wake(self):
        self.runner.config['turn_timeout_seconds'] = 7200
        _,rpc = self.clocked([(1,1,event('item/started',threadId='root',item={'type':'commandExecution'})),
                              (3600,2,None), (46,46,self.root_completion()[0]), (1,1,self.root_completion()[1])])
        self.runner.wake = m.WakeGuard()
        self.assertEqual(self.runner.agent('plan', {}), {'from':'root'})
        self.assertFalse(self.runner.state['active']['awaiting_response'])
        self.assertEqual(self.runner.state['active']['sleep_seconds'], 3598)
        self.assertEqual(self.runner.state['active']['sleep_at_progress'], 3598)
        self.assertFalse(rpc.closed)

    def test_long_command_keeps_full_execution_timeout_after_first_response(self):
        _,rpc=self.clocked([(150,1,event('item/started', threadId='root',item={'type':'commandExecution'})),
                            (1799,2,None),(2,1,None)])
        self.runner.run(once=True)
        self.assertEqual(len(rpc.script), 0)
        self.assertEqual(self.runner.state['retry_cause'], 'idle')

    def final_start(self, item_id='answer'):
        return event('item/started', threadId='root', turnId='root-turn',
                     item={'type':'agentMessage', 'id':item_id, 'phase':'final_answer'})

    def test_incomplete_answer_times_out_across_repeated_sleep_and_ignores_stale_chunks(self):
        self.runner.config['turn_timeout_seconds'] = 7200
        _,rpc = self.clocked([
            (1,1,self.final_start('old')), (1,1,self.final_start()),
            (70,70,event('item/agentMessage/delta',threadId='root',itemId='answer',delta='{"action":')),
            (3600,1,None), (25,25,None), (3600,1,None),
            (22,22,event('item/agentMessage/delta',threadId='root',itemId='old',delta='late')),
            (24,24,None), (17,17,None)])
        self.runner.wake = m.WakeGuard()
        self.runner.run(once=True)
        self.assertEqual(rpc.script, [])
        self.assertTrue(rpc.closed)
        self.assertIn('最终结果连续 90 秒', self.runner.state['last_error'])
        self.assertEqual(self.runner.state['retry_cause'], 'idle')
        self.assertEqual(self.runner.state['active']['plan_idle_streak'], 1)
        self.assertFalse((self.runner.runtime/'runs/existing/result.json').exists())

    def test_final_chunks_reset_deadline_and_completion_survives_wake_grace(self):
        self.runner.config['turn_timeout_seconds'] = 7200
        message, done = self.root_completion()
        message['params']['item']['id'] = 'answer'
        self.clocked([(1,1,self.final_start()),
                      (80,80,event('item/agentMessage/delta',threadId='root',itemId='answer',delta='{')),
                      (70,70,None), (3600,1,None), (25,25,None), (1,1,message), (1,1,done)])
        self.runner.wake = m.WakeGuard()
        self.assertEqual(self.runner.agent('plan', {}), {'from':'root'})

    def test_tool_after_answer_switches_back_to_regular_timeout(self):
        self.runner.config['turn_timeout_seconds'] = 7200
        self.clocked([(1,1,self.final_start()),
                      (1,1,event('item/started', threadId='root',item={'type':'commandExecution'})),
                      (500,500,None), *[(1,1,e) for e in self.root_completion()]])
        self.assertEqual(self.runner.agent('plan', {}), {'from':'root'})
        self.assertFalse(self.runner.state['active']['finalizing'])

    def test_legitimate_parent_and_child_progress_reset_idle_and_clear_old_errors(self):
        retry=event('error',threadId='root',willRetry=True,error={'message':'reconnecting'})
        _,rpc=self.clocked([
            (50,1,retry),
            (50,1,collab(model='gpt-6.2-sol')),
            (1000,1,event('turn/started',threadId='sol-id',turn={'id':'s-turn','status':'inProgress'})),
            (1000,1,event('item/commandExecution/outputDelta',threadId='sol-id',delta='progress')),
            (1000,1,event('turn/completed',threadId='sol-id',turn={'id':'s-turn','status':'completed'})),
            (1000,1,self.root_completion()[0]),(0,0,self.root_completion()[1]),
        ])
        self.runner.state['active']['last_transport_error']={'message':'obsolete'}
        self.assertEqual(self.runner.agent('plan',{}),{'from':'root'})
        self.assertNotIn('last_transport_error',self.runner.state['active'])
        self.assertGreater(self.runner.state['active']['last_event_at'],10000+1800)
        self.assertFalse(rpc.closed)

    def test_global_notifications_and_other_roots_do_not_hide_stall(self):
        _,rpc=self.clocked([
            (1000,1,event('account/rateLimits/updated',rateLimits={})),
            (801,1,event('item/agentMessage/delta',threadId='other',delta='unrelated')),
        ])
        self.runner.run(once=True)
        self.assertEqual(self.runner.state['status'],'waiting:retry')
        self.assertEqual(self.runner.state['active']['last_event_at'],10000)
        self.assertTrue(rpc.closed)

    def test_terminal_error_fails_early_but_quota_keeps_wait_deadline(self):
        for quota in (False,True):
            with self.subTest(quota=quota):
                message={'message':'fatal transport'} if not quota else {'codexErrorInfo':'usageLimitExceeded','message':'quota exceeded'}
                self.runner.state.pop('next_run_at', None)
                clock,rpc=self.clocked([(1,1,event('error',threadId='root',willRetry=False,error=message))])
                self.runner.run(once=True)
                self.assertEqual(self.runner.state['status'],'waiting:quota' if quota else 'waiting:retry')
                self.assertTrue(rpc.closed)
                if quota:
                    self.assertEqual(self.runner.state['quota']['ordinaryUsageAllowed'],False)
                    self.assertGreater(self.runner.state['next_run_at'],9999999999)
                # The next iteration intentionally reuses the fixture and new clock.
                self.clock_patch.stop();self.mono_patch.stop()

    def test_pause_has_precedence_over_stall_and_preserves_quota(self):
        clock,rpc=self.clocked([(1801,1,m.Paused())])
        self.runner.state['quota']={'ordinaryUsageAllowed':False}
        self.runner.state['next_run_at']=123456
        with self.assertRaises(m.Paused):self.runner.agent('plan',{})
        self.assertEqual(self.runner.state['next_run_at'],123456)
        self.assertFalse(self.runner.state['quota']['ordinaryUsageAllowed'])
        self.assertTrue(rpc.sent)


    def test_configured_timeout_and_stale_parent_turn_do_not_reset_watchdog(self):
        self.runner.config['protocol_idle_timeout_seconds'] = 60
        _,rpc=self.clocked([
            (30,1,event('item/agentMessage/delta',threadId='root',turnId='previous-turn',delta='old')),
            (31,1,None),
        ])
        self.runner.run(once=True)
        self.assertEqual(self.runner.state['status'],'waiting:retry')
        self.assertEqual(self.runner.state['active']['protocol_idle_timeout_seconds'],60)
        self.assertEqual(self.runner.state['active']['last_progress_at'],10000)
        self.assertIn('60 秒',self.runner.state['last_error'])
        self.assertTrue(rpc.closed)

    def test_existing_monotonic_turn_limit_still_applies(self):
        _,rpc=self.clocked([(31,31,None)])
        with self.assertRaisesRegex(m.TurnFailure,'单轮超过'):
            self.runner.agent('plan',{})
        self.assertTrue(rpc.sent)


class ReviewRecoveryTests(unittest.TestCase):
    root_completion = fixtures.RunnerProtocolTests.root_completion

    def setUp(self):
        fixtures.RunnerProtocolTests.setUp(self)
        self.role = self.runner.runtime / 'roles/acceptance.md'
        self.role.write_text('Read-only acceptance policy')
        self.runner.git = Mock(return_value='delivered-head')
        self.runner.state_path = self.runner.runtime / 'state.json'
        self.runner.save = lambda: m.Runner.save(self.runner)
        self.runner.state['active'].update(phase='review', base_sha='delivered-head')
        self.runner.state['task'] = {'issue_number': 23, 'delivery_sha': 'delivered-head',
                                     'validation': {'passed': True}}
        self.payload = {'issue': {'number': 23, 'body': 'review evidence' * 5000},
                        'delivery_sha': 'delivered-head', 'validation': {'passed': True}}
        fixtures.RunnerProtocolTests.save_initial_prompt(self, self.payload)
        self.clock = Clock()
        for func, attr in [('time', 'wall'), ('monotonic', 'mono')]:
            clock_patch = patch.object(m.time, func, side_effect=lambda attr=attr: getattr(self.clock, attr))
            clock_patch.start()
            self.addCleanup(clock_patch.stop)
        self.runner.state.update(phase='review', cycle=3)
        self.runner.github = Mock()
        self.runner.step = lambda: self.runner.agent('review', self.payload)

    def attempt(self, script):
        rpc = ScriptRPC(self.clock, script)
        rpc.resumed_turns = [{'id': 'root-turn', 'status': 'interrupted'}]
        self.runner.rpc = rpc
        self.runner.server = lambda: rpc
        self.runner.run(once=True)
        return rpc

    def pass_backoff(self):
        self.clock.advance(self.runner.state['next_run_at'] - self.clock.wall + 1)

    def stall(self, *events):
        return self.attempt([(0, 0, e) for e in events] + [(1801, 1, None)])

    def start_planning(self):
        self.runner.state['phase'] = self.runner.state['active']['phase'] = 'plan'
        self.runner.state.pop('task')
        self.runner.changed_paths = Mock(return_value=[])
        self.runner.step = lambda: self.runner.agent('plan', self.payload)
        for _ in range(2):
            self.stall()
            self.pass_backoff()

    def test_two_planning_timeouts_restart_with_latest_context_without_publishing(self):
        self.start_planning()
        self.payload['cycle'] = 3
        fresh = self.attempt([(0,0,e) for e in self.root_completion()])
        self.assertEqual(fresh.requests[0][0], 'thread/start')
        self.assertIn('CURRENT RULES product-manager', fresh.requests[0][1]['developerInstructions'])
        self.assertIn('"cycle"', fresh.requests[1][1]['input'][0]['text'])
        self.assertEqual(self.runner.state['active']['replaces_run_id'], 'existing')
        self.assertEqual(m.read_json(self.runner.runtime/'runs/existing/idle-recovery.json')['plan_idle_streak'], 2)
        self.assertNotIn('task', self.runner.state)
        self.assertEqual(self.runner.state['cycle'], 3)

    def test_planner_keeps_original_run_if_files_changed(self):
        self.start_planning()
        self.runner.changed_paths.return_value = ['unexpected.ts']
        self.assertEqual(self.attempt([]).requests, [])
        self.assertEqual(self.runner.state['status'], 'needs_attention')
        self.assertEqual(self.runner.state['active']['run_id'], 'existing')

    def test_two_proven_timeouts_archive_then_open_fresh_review_after_backoff(self):
        old_dir = self.runner.runtime / 'runs/existing'
        original = (old_dir / 'input.json').read_bytes()
        first = self.stall()
        self.assertEqual(first.requests[0][0], 'thread/resume')
        self.assertEqual(self.runner.state['active']['review_idle_streak'], 1)
        self.assertEqual(self.runner.state['next_run_at'] - self.clock.wall, 60)
        before_backoff = self.attempt([])
        self.assertEqual(before_backoff.requests, [])
        self.pass_backoff()
        self.runner.state = m.read_json(self.runner.state_path)  # restart after first timeout
        second = self.stall()
        self.assertEqual(second.requests[0][0], 'thread/resume')
        self.assertEqual(self.runner.state['active']['review_idle_streak'], 2)
        self.assertEqual(self.runner.state['next_run_at'] - self.clock.wall, 120)
        self.assertFalse((old_dir / 'result.json').exists())
        self.assertFalse((old_dir / 'idle-recovery.json').exists())
        self.pass_backoff()
        self.payload['issue']['comments'] = ['latest reviewer comment']
        fresh = self.attempt([(0, 0, e) for e in self.root_completion()])
        self.assertEqual(fresh.requests[0][0], 'thread/start')
        self.assertIn('Read-only acceptance policy', fresh.requests[0][1]['developerInstructions'])
        self.assertEqual(fresh.requests[1][1]['outputSchema'], m.SCHEMAS['review'])
        prompt = fresh.requests[1][1]['input'][0]['text']
        self.assertEqual(prompt.count(self.payload['issue']['body']), 1)
        self.assertIn('latest reviewer comment', prompt)
        active = self.runner.state['active']
        self.assertEqual(active['replaces_run_id'], 'existing')
        self.assertNotEqual(active['run_id'], 'existing')
        self.assertEqual(m.read_json(old_dir / 'idle-recovery.json')['review_idle_streak'], 2)
        self.assertEqual((old_dir / 'input.json').read_bytes(), original)
        self.assertTrue((old_dir / 'events.jsonl').exists())
        self.assertEqual(self.runner.state['task'],
                         {'issue_number': 23, 'delivery_sha': 'delivered-head', 'validation': {'passed': True}})
        self.assertEqual(self.runner.state['cycle'], 3)
        self.assertNotIn('correction', active)
        self.assertFalse((old_dir / 'result.json').exists())

    def start_development(self):
        self.runner.state['phase'] = self.runner.state['active']['phase'] = 'develop'
        self.runner.state['task'] = {'issue_number': 14, 'base_sha': 'delivered-head', 'attempt': 0}
        (self.runner.runtime / 'roles/developer.md').write_text('Developer policy')
        self.runner.fingerprint = Mock(return_value=[('draft.ts', 'original-digest')])
        self.runner.step = lambda: self.runner.agent('develop', self.payload)

    def test_development_handoff_preserves_partial_files_and_current_task(self):
        self.start_development()
        original_task = self.runner.state['task'].copy()
        self.stall()
        self.pass_backoff()
        self.stall()
        self.runner.state = m.read_json(self.runner.state_path)
        self.assertEqual(self.runner.state['active']['idle_worktree'], [['draft.ts', 'original-digest']])
        self.pass_backoff()
        rpc = self.attempt([(0, 0, e) for e in self.root_completion()])
        self.assertEqual(rpc.requests[0][0], 'thread/start')
        self.assertIn('Developer policy', rpc.requests[0][1]['developerInstructions'])
        self.assertIn('未跟踪文件', rpc.requests[1][1]['input'][0]['text'])
        self.assertEqual(self.runner.state['active']['replaces_run_id'], 'existing')
        self.assertEqual(self.runner.state['task'], original_task)

    def test_development_keeps_session_if_checkout_changed_during_backoff(self):
        self.start_development()
        self.stall()
        self.pass_backoff()
        self.stall()
        self.runner.fingerprint.return_value = [('draft.ts', 'new-digest')]
        self.pass_backoff()
        rpc = self.stall()
        self.assertEqual(rpc.requests[0][0], 'thread/resume')
        self.assertEqual(self.runner.state['active']['run_id'], 'existing')
        self.assertEqual(self.runner.state['active']['develop_idle_streak'], 1)

    def test_unconfirmed_child_breaks_streak_and_blocks_replacement(self):
        self.stall()
        self.pass_backoff()
        rpc = self.stall(collab(model='gpt-6.2-sol'), event('turn/started', threadId='sol-id',
                         turn={'id': 'child-turn', 'status': 'inProgress'}))
        self.assertIn('sol-id', {item['params']['threadId'] for item in rpc.sent})
        self.assertNotIn('review_idle_streak', self.runner.state['active'])
        self.pass_backoff()
        self.runner.state['active'].update(review_idle_streak=2,
                                           children=[{'id': 'sol-id', 'status': 'stopping'}])
        retry = self.stall()
        self.assertEqual(retry.requests[0][0], 'thread/resume')
        self.assertEqual(self.runner.state['active']['run_id'], 'existing')
        self.assertNotIn('review_idle_streak', self.runner.state['active'])

    def test_other_protocol_failure_breaks_timeout_streak(self):
        self.stall()
        self.pass_backoff()
        self.attempt([(1, 1, event('error', threadId='root', willRetry=False,
                                   error={'message': 'fatal non-quota transport error'}))])
        self.assertNotIn('review_idle_streak', self.runner.state['active'])
        self.pass_backoff()
        again = self.stall()
        self.assertEqual(again.requests[0][0], 'thread/resume')
        self.assertEqual(self.runner.state['active']['review_idle_streak'], 1)

    def test_quota_preflight_does_not_replace_or_consume_streak(self):
        self.runner.state['active']['review_idle_streak'] = 2
        self.runner.check_quota.side_effect = m.QuotaWait(self.clock.wall + 1800)
        rpc = self.attempt([])
        self.assertEqual(rpc.requests, [])
        self.assertEqual(self.runner.state['status'], 'waiting:quota')
        self.assertEqual(self.runner.state['active']['run_id'], 'existing')
        self.assertEqual(self.runner.state['active']['review_idle_streak'], 2)

    def test_paused_runner_does_not_replace_or_consume_streak(self):
        self.runner.state['active']['review_idle_streak'] = 2
        (self.runner.runtime / 'paused').touch()
        rpc = self.attempt([])
        self.assertEqual(rpc.requests, [])
        self.assertEqual(self.runner.state['status'], 'paused')
        self.assertEqual(self.runner.state['active']['run_id'], 'existing')
        self.assertEqual(self.runner.state['active']['review_idle_streak'], 2)


if __name__=='__main__':unittest.main()
