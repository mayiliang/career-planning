"""Offline regression for a real quota-query lock and short scheduler waits."""
import copy
from pathlib import Path
import tempfile
import threading
import time
import unittest
from unittest.mock import Mock, patch

import auto_coding as m
import quota_sync as q
from test_quota_sync import full


class PendingQuotaTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.addCleanup(self.temp.cleanup)
        self.root=Path(self.temp.name)
        m.atomic_json(self.root/'config.json',{'repository':'owner/repo','workspace':str(self.root),'codex':'never-run'})
        self.runner=m.Runner(self.root)
        self.runner.state={'phase':'develop','status':'ready:develop','failures':44,'last_error':'old confirmation failure',
                           'task':{'id':'task10','issue_number':10},
                           'active':{'run_id':'a'*32,'thread_id':'original-thread','turn_id':'original-turn'}}
        self.task=copy.deepcopy(self.runner.state['task']);self.active=copy.deepcopy(self.runner.state['active'])
        self.runner.github=Mock();self.runner.log=Mock();self.runner.close_server=Mock()
        self.runner.checkpoint=self.runner.save
        self.cache=q.QuotaCache(self.root);self.runner.quota_cache=lambda:self.cache
        self.runner.step=Mock(side_effect=self.runner.check_quota)
        self.runner.server=Mock(side_effect=AssertionError('No extra RPC allowed'))
        m.STOP.clear();self.addCleanup(m.STOP.clear)

    def worker(self, response=None, failure=None):
        entered,release=threading.Event(),threading.Event()
        def fetch():
            entered.set()
            if not release.wait(3):raise AssertionError('Unreleased test worker')
            if failure:raise failure
            return response
        thread=threading.Thread(target=lambda:self.cache.refresh(force=True,fetch=fetch))
        thread.start();self.assertTrue(entered.wait(1))
        def finish():
            release.set();thread.join(3);self.assertFalse(thread.is_alive())
        self.addCleanup(finish)
        return finish

    def pending(self):
        start=time.time();self.runner.run(once=True);end=time.time()
        state=self.runner.state
        self.assertEqual(state['status'],'waiting:quota_check')
        self.assertEqual(state['failures'],44);self.assertNotIn('last_error',state)
        self.assertGreaterEqual(state['next_run_at'],start+5)
        self.assertLessEqual(state['next_run_at'],end+5)
        self.assertEqual(state['task'],self.task);self.assertEqual(state['active'],self.active)
        self.assertEqual(self.runner.log.call_args.args[0],'quota_check_pending')
        self.runner.server.assert_not_called();self.runner.close_server.assert_not_called()

    def recheck(self):
        self.runner.state['next_run_at']=time.time()-1
        self.runner.run(once=True)

    def test_pending_then_success_preserves_task_and_thread(self):
        finish=self.worker(full());self.pending();finish();self.recheck()
        self.assertEqual(self.runner.state['status'],'ready:develop')
        self.assertEqual(self.runner.state['failures'],0)
        self.assertNotIn('next_run_at',self.runner.state)
        self.assertEqual(self.runner.state['active'],self.active)
        self.assertEqual(self.runner.state['task'],self.task)
        self.assertTrue(self.runner.state['quota']['ordinaryUsageAllowed'])
        self.runner.close_server.assert_not_called()

    def test_pending_then_denied_preserves_failure_count_and_quota_deadline(self):
        finish=self.worker(full(False,100));self.pending();finish();self.recheck()
        self.assertEqual(self.runner.state['status'],'waiting:quota')
        self.assertEqual(self.runner.state['failures'],44)
        self.assertEqual(self.runner.state['quota_wait_scope'],'codex')
        self.assertGreater(self.runner.state['next_run_at'],time.time()+3600)
        self.assertEqual(self.runner.state['active'],self.active)
        self.runner.close_server.assert_called_once()

    def test_pending_then_failure_uses_real_failure_policy(self):
        finish=self.worker(failure=RuntimeError('fake network failure'))
        self.pending();finish();self.recheck()
        self.assertEqual(self.runner.state['status'],'waiting:retry')
        self.assertEqual(self.runner.state['failures'],45)
        self.assertGreater(self.runner.state['next_run_at'],time.time()+3590)
        self.runner.close_server.assert_called_once()

    def test_pending_then_incomplete_response_cannot_unlock(self):
        finish=self.worker({'ordinaryUsageAllowed':True});self.pending();finish();self.recheck()
        self.assertEqual(self.runner.state['status'],'waiting:retry')
        self.assertEqual(self.runner.state['failures'],45)
        self.assertNotIn('quota_checked_at',self.runner.state)

    def test_fresh_snapshot_still_usable_during_concurrent_query(self):
        self.cache.record(full(),time.time()-11,time.time()-11)
        finish=self.worker(full());self.runner.run(once=True)
        self.assertEqual(self.runner.state['status'],'ready:develop')
        self.runner.server.assert_not_called();finish()

    def test_query_publication_after_first_read_is_rechecked(self):
        def completed():
            self.cache.record(full())
            return False
        with patch.object(self.cache,'refresh',return_value=False),patch.object(self.cache,'checking',side_effect=completed):
            self.runner.check_quota()
        self.assertTrue(self.runner.state['quota']['ordinaryUsageAllowed'])
        self.runner.server.assert_not_called()

    def test_unknown_without_inflight_is_not_indefinitely_pending(self):
        with patch.object(self.cache,'refresh',return_value=False),patch.object(self.cache,'checking',return_value=False):
            self.runner.run(once=True)
        self.assertEqual(self.runner.state['status'],'waiting:retry')
        self.assertEqual(self.runner.state['failures'],45)

    def test_paused_pending_does_not_resume_after_result_is_available(self):
        finish=self.worker(full());self.pending();finish()
        (self.root/'paused').touch();calls=self.runner.step.call_count
        self.recheck()
        self.assertEqual(self.runner.state['status'],'paused')
        self.assertEqual(self.runner.state['resume_status'],'waiting:quota_check')
        self.assertEqual(self.runner.step.call_count,calls)
        self.assertEqual(self.runner.state['failures'],44)
        self.assertEqual(self.runner.state['active'],self.active)

    def test_pause_and_stop_win_at_pending_exception_boundary(self):
        for stopped in (False,True):
            with self.subTest(stopped=stopped):
                self.runner.state.update(status='ready:develop');self.runner.state.pop('next_run_at',None)
                def race():
                    if stopped:m.STOP.set()
                    else:(self.root/'paused').touch()
                    raise m.QuotaCheckPending('controlled contention')
                self.runner.step.side_effect=race;self.runner.run(once=True)
                self.assertEqual(self.runner.state['status'],'stopped' if stopped else 'paused')
                self.assertEqual(self.runner.state['failures'],44)
                self.assertFalse(any(c.args[0]=='quota_check_pending' for c in self.runner.log.call_args_list))
                (self.root/'paused').unlink(missing_ok=True);m.STOP.clear()

    def test_pause_prevents_query_and_does_not_change_github_scope(self):
        (self.root/'paused').touch();self.runner.state['quota_wait_scope']='github'
        with patch.object(self.cache,'refresh') as refresh:
            with self.assertRaises(m.Paused):self.runner.check_quota()
        refresh.assert_not_called();self.assertEqual(self.runner.state['quota_wait_scope'],'github')

    def test_stop_arriving_during_refresh_prevents_using_even_fresh_result(self):
        def finish_and_stop(**kwargs):
            self.cache.record(full());m.STOP.set()
        with patch.object(self.cache,'refresh',side_effect=finish_and_stop):
            with self.assertRaises(m.Paused):self.runner.check_quota()
        self.assertNotIn('quota_checked_at',self.runner.state)


if __name__=='__main__':unittest.main()
