import copy
import json
from pathlib import Path
import subprocess
import tempfile
import time
import unittest
from unittest.mock import Mock, patch

import auto_coding as m


class RecoveryTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.repo = self.root / 'repo'
        self.repo.mkdir()
        self.git('init', '-b', 'auto_coding')
        self.git('config', 'user.name', 'Recovery Test')
        self.git('config', 'user.email', 'test@example.invalid')
        self.git('remote', 'add', 'origin', 'https://github.com/owner/repo')
        (self.repo / 'lesson.txt').write_text('original\n')
        self.git('add', '.')
        self.git('commit', '-m', 'base')
        base = self.git('rev-parse', 'HEAD')
        (self.repo / 'lesson.txt').write_text('preserved implementation\n')
        (self.repo / 'evidence.md').write_text('saved evidence\n')
        self.task_id = 'a' * 32
        self.git('stash', 'push', '--include-untracked', '-m', 'career-auto-coding-deferred:' + self.task_id)
        self.stash = self.git('rev-parse', 'stash@{0}')
        self.archive = {'id': self.task_id, 'issue_number': 8, 'attempt': 4,
                        'plan': {'title': 'Original task'}, 'base_sha': base,
                        'partial_work_stash': self.stash, 'review': {'verdict': 'defer', 'feedback': 'Reproduce nine failures'},
                        'validation': {'passed': False}, 'feedback': 'Old generic error'}
        m.atomic_json(self.root / 'config.json', {'workspace': str(self.repo), 'repository': 'owner/repo'})
        m.atomic_json(self.root / 'history' / (self.task_id + '.json'), self.archive)
        m.atomic_json(self.root / 'state.json', {'phase': 'plan', 'status': 'waiting:research', 'cycle': 4,
                                               'next_run_at': time.time() + 21600})
        self.runner = m.Runner(self.root)
        self.runner.github = Mock()
        self.runner.github.request.return_value = {'state': 'open', 'labels': [{'name': 'auto-coding'}]}

    def git(self, *args):
        return subprocess.check_output(['git', *args], cwd=self.repo, stderr=subprocess.STDOUT, text=True).strip()

    def queue(self):
        self.runner.queue_recovery(self.task_id, 'Verify sleep correlation before retesting', 'b' * 32)

    def test_recovers_tracked_and_untracked_work_without_dropping_snapshot(self):
        # Infrastructure may have advanced while the task was deferred.
        (self.repo / 'console.txt').write_text('new infrastructure')
        self.git('add', '.'); self.git('commit', '-m', 'infra')
        self.queue()
        self.assertEqual(self.runner.state['phase'], 'recover')
        self.runner.step()
        self.assertEqual(self.runner.state['phase'], 'develop')
        self.assertEqual(self.runner.state['task']['attempt'], 4)
        self.assertIn('Reproduce nine failures', self.runner.state['task']['feedback'])
        self.assertEqual((self.repo / 'lesson.txt').read_text(), 'preserved implementation\n')
        self.assertEqual((self.repo / 'evidence.md').read_text(), 'saved evidence\n')
        self.assertIn(self.stash, self.git('stash', 'list', '--format=%H'))
        self.assertEqual(m.read_json(self.root / 'history' / (self.task_id + '.json')), self.archive)
        self.queue()  # replay after state save but before acknowledging the request
        self.assertEqual(self.runner.state['phase'], 'develop')

    def test_network_retry_does_not_apply_snapshot_twice(self):
        self.queue()
        self.runner.github.comment.side_effect = RuntimeError('temporary network error')
        with self.assertRaises(RuntimeError): self.runner.step()
        self.assertEqual(self.runner.state['task']['recovery']['status'], 'applied')
        self.runner.github.comment.side_effect = None
        with patch.object(self.runner, 'git', wraps=self.runner.git) as git:
            self.runner.step()
        self.assertFalse(any(c.args[:2] == ('stash', 'apply') for c in git.call_args_list))

    def test_interrupted_apply_stops_for_review_without_reapplying(self):
        self.queue()
        self.runner.state['task']['recovery']['status'] = 'applying'
        with patch.object(self.runner, 'git', wraps=self.runner.git) as git:
            with self.assertRaises(m.Attention): self.runner.step()
        self.assertFalse(any(c.args[:2] == ('stash', 'apply') for c in git.call_args_list))

    def test_conflict_preserves_snapshot_and_stops(self):
        (self.repo / 'lesson.txt').write_text('other product revision\n')
        self.git('add', '.'); self.git('commit', '-m', 'other change')
        self.queue()
        with self.assertRaises(m.Attention): self.runner.step()
        self.assertEqual(self.runner.state['task']['recovery']['status'], 'applying')
        self.assertIn(self.stash, self.git('stash', 'list', '--format=%H'))

    def test_dirty_workspace_and_active_task_are_rejected(self):
        (self.repo / 'unrelated.txt').write_text('keep')
        with self.assertRaises(ValueError): self.queue()
        self.assertEqual((self.repo / 'unrelated.txt').read_text(), 'keep')
        (self.repo / 'unrelated.txt').unlink()
        self.runner.state['active'] = {'run_id': 'other'}
        with self.assertRaises(ValueError): self.queue()

    def test_quota_pause_is_not_bypassed(self):
        (self.root / 'paused').touch()
        self.runner.state['resume_status'] = 'waiting:quota'
        self.runner.state['next_run_at'] = deadline = time.time() + 600
        with self.assertRaises(ValueError): self.queue()
        self.assertTrue((self.root / 'paused').exists())
        self.assertEqual(self.runner.state['next_run_at'], deadline)

    def test_replay_finishes_pause_release_after_crash(self):
        (self.root / 'paused').touch()
        with patch.object(self.runner, 'release_recovery_pause', side_effect=OSError('simulated crash')):
            with self.assertRaises(OSError): self.queue()
        self.assertTrue((self.root / 'paused').exists())
        self.queue()
        self.assertFalse((self.root / 'paused').exists())
        self.assertEqual(self.runner.state['phase'], 'recover')

    def test_replay_preserves_newer_operator_pause(self):
        path = self.root / 'paused'
        path.touch()
        with patch.object(self.runner, 'release_recovery_pause', side_effect=OSError('simulated crash')):
            with self.assertRaises(OSError): self.queue()
        import os
        stamp = self.runner.state['task']['recovery']['paused_marker'] + 1000000
        os.utime(path, ns=(stamp, stamp))
        self.queue()
        self.assertTrue(path.exists())

    def test_closed_issue_is_not_restored(self):
        self.queue()
        self.runner.github.request.return_value = {'state': 'closed', 'labels': [{'name': 'auto-coding'}]}
        with self.assertRaises(m.Attention): self.runner.step()
        self.assertEqual(self.runner.changed_paths(), [])

    def test_invalid_id_and_missing_snapshot_are_rejected(self):
        with self.assertRaises(ValueError): self.runner.queue_recovery('../state', 'why', 'x')
        self.git('stash', 'clear')
        with self.assertRaises(ValueError): self.queue()

    def test_planning_reuses_archived_task_and_preserves_attempt(self):
        self.runner.github.issues.side_effect = [[{'number': 8}], []]
        result = {'action': 'implement', 'issue_number': 8, 'title': 'Diagnose old task', 'body': 'Specific reproduction',
                  'priority': 'P1', 'decision_summary': 'New sleep evidence'}
        def agent(*args):
            self.runner.state['active'] = {'run_id': 'c' * 32}
            return result
        self.runner.agent = agent
        self.runner.step()
        self.assertEqual(self.runner.state['task']['id'], self.task_id)
        self.assertEqual(self.runner.state['task']['attempt'], 4)
        self.assertEqual(self.runner.state['phase'], 'recover')
        self.assertNotIn('active', self.runner.state)


class AwakeTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        root = Path(tmp.name)
        m.atomic_json(root / 'config.json', {'workspace': str(root), 'repository':'owner/repo'})
        self.runner = m.Runner(root)
        self.runner.state.update(phase='validate', status='ready:validate')
        self.runner.github = Mock()
        self.runner.sync_quota_cache = Mock()
        self.runner.checkpoint = self.runner.save
        self.guard = Mock()
        for p in [patch.object(m.sys, 'platform', 'darwin'), patch.object(m.subprocess, 'Popen', return_value=self.guard)]:
            self.start = p.start()
            self.addCleanup(p.stop)
        m.STOP.clear()
        self.addCleanup(m.STOP.clear)

    def test_continuous_steps_and_short_quota_poll_share_one_assertion(self):
        phases = []
        def step():
            self.guard.terminate.assert_not_called()
            phases.append(self.runner.state['phase'])
            if len(phases) == 1:
                self.runner.state['phase'] = 'review'
            elif len(phases) == 2:
                raise m.QuotaCheckPending()
            elif len(phases) == 3:
                self.runner.state['phase'] = 'accept'
            else:
                (self.runner.runtime / 'paused').touch()
        def poll(_):
            self.guard.terminate.assert_not_called()
            self.runner.state.pop('next_run_at')
        self.runner.step = step
        with patch.object(m.STOP, 'wait', side_effect=poll):
            self.runner.run()
        self.assertEqual(phases, ['validate','review','review','accept'])
        self.start.assert_called_once()
        self.guard.terminate.assert_called_once()
        self.assertEqual(self.runner.state['status'], 'paused')

    def test_release_before_waiting_and_do_not_reacquire_during_backoff(self):
        for reason in ('quota', 'network', 'research'):
            with self.subTest(reason=reason):
                self.start.reset_mock()
                m.STOP.clear()
                self.runner.state = {'phase':'review'}
                def step():
                    if reason == 'quota':
                        raise m.QuotaWait(time.time()+500)
                    if reason == 'network':
                        raise m.GitHubReadInterrupted('network')
                    self.runner.state.update(status='waiting:research', next_run_at=time.time()+500)
                def wait(_):
                    self.guard.terminate.assert_called_once()
                    m.STOP.set()
                self.runner.step = step
                with patch.object(m.STOP, 'wait', side_effect=wait):
                    self.runner.run()
                self.start.assert_called_once()
                self.guard.terminate.assert_called_once()

    def test_ongoing_quota_reader_cannot_prevent_sleep_indefinitely(self):
        self.runner.step = Mock(side_effect=m.QuotaCheckPending())
        ticks = [100]
        self.runner.settling_after_sleep = lambda: False
        def wait(_):
            if ticks[0] == 100:
                self.guard.terminate.assert_not_called()
                ticks[0] += 61
                self.runner.state.pop('next_run_at')
            else:
                self.guard.terminate.assert_called_once()
                m.STOP.set()
        with patch.object(m.time, 'monotonic', side_effect=lambda: ticks[0]), patch.object(m.STOP,'wait',side_effect=wait):
            self.runner.run()
        self.start.assert_called_once()
        self.guard.terminate.assert_called_once()

    def test_waiting_runner_never_acquires_and_once_always_releases(self):
        self.runner.state['next_run_at'] = time.time() + 3600
        self.runner.run(once=True)
        self.start.assert_not_called()
        self.runner.state.pop('next_run_at')
        self.runner.step = Mock(side_effect=m.Paused())
        self.runner.run(once=True)
        self.start.assert_called_once()
        self.guard.terminate.assert_called_once()

    def test_awake_guard_is_scoped_and_released_on_error(self):
        guard = Mock()
        with patch.object(m.sys, 'platform', 'darwin'), patch.object(m.subprocess, 'Popen', return_value=guard) as start:
            with self.assertRaises(ValueError):
                with m.active_work_awake(): raise ValueError('test error')
        self.assertEqual(start.call_args.args[0][:3], ['/usr/bin/caffeinate', '-i', '-w'])
        guard.terminate.assert_called_once()
        guard.wait.assert_called_once()

    def test_other_platforms_do_not_start_guard(self):
        with patch.object(m.sys, 'platform', 'linux'), patch.object(m.subprocess, 'Popen') as start:
            with m.active_work_awake(): pass
        start.assert_not_called()


if __name__ == '__main__': unittest.main()
