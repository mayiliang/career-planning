import tempfile
import time
import unittest
from pathlib import Path
from unittest.mock import Mock, patch

import auto_coding as m


class StartupTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        m.atomic_json(self.root/'config.json', {'workspace':str(self.root),'repository':'owner/repo'})
        self.runner = m.Runner(self.root)
        self.runner.github = Mock()
        self.runner.step = Mock()
        self.runner.checkpoint = self.runner.save
        self.runner.close_server = Mock()

    def test_auth_failure_pauses_without_retry_storm(self):
        self.runner.github.ensure_labels.side_effect = m.Attention('GitHub 登录失效')
        self.runner.run(once=True)
        self.assertEqual(self.runner.state['status'],'needs_attention')
        self.assertTrue((self.root/'paused').exists())
        self.runner.run(once=True)
        self.runner.github.ensure_labels.assert_called_once()
        self.runner.step.assert_not_called()

    def test_future_backoff_prevents_startup_network_requests(self):
        deadline=time.time()+600
        self.runner.state.update(status='waiting:retry',next_run_at=deadline)
        self.runner.run(once=True)
        self.runner.github.ensure_labels.assert_not_called()
        self.assertEqual(self.runner.state['next_run_at'],deadline)

    def test_network_failure_uses_regular_backoff(self):
        self.runner.github.ensure_labels.side_effect = RuntimeError('TLS connection failed')
        self.runner.run(once=True)
        self.assertEqual(self.runner.state['status'],'waiting:retry')
        self.assertEqual(self.runner.state['failures'],1)
        self.assertGreater(self.runner.state['next_run_at'],time.time())
        self.runner.step.assert_not_called()

    def test_quota_failure_preserves_server_reset_deadline(self):
        self.runner.github.ensure_labels.side_effect=m.QuotaWait(12345678999,'GitHub 请求受限')
        self.runner.run(once=True)
        self.assertEqual(self.runner.state['status'],'waiting:quota')
        self.assertEqual(self.runner.state['next_run_at'],12345678999)

    def test_interrupted_reads_have_bounded_backoff_across_restarts(self):
        self.runner.state.update(failures=71, retry_cause='idle', retry_streak=34)
        with patch.object(m.time, 'time', return_value=10000):
            for delay in [15, 30, 60, 120, 240, 300, 300]:
                self.runner.schedule_retry(m.GitHubReadInterrupted('GitHub 读取中断'))
                self.runner.state = m.read_json(self.root/'state.json')
                self.assertEqual(self.runner.state['next_run_at'], 10000 + delay)
            self.runner.schedule_retry(m.QuotaCheckFailed('无法确认额度'))
            self.assertEqual(self.runner.state['next_run_at'], 10060)
            self.assertEqual(self.runner.state['retry_streak'], 1)
            self.runner.schedule_retry(m.ProtocolIdleTimeout('无有效进展'))
            self.assertEqual(self.runner.state['next_run_at'], 10060)
            self.assertEqual(self.runner.state['failures'], 80)
        self.runner.run(once=True)
        self.assertNotIn('retry_cause', self.runner.state)
        self.assertNotIn('retry_streak', self.runner.state)

    def test_fast_path_only_for_transient_reads(self):
        github = m.GitHub('owner/repo', self.root)
        github.token = Mock(return_value='fixture')
        github.opener = Mock()
        cases = [('GET', m.urllib.error.URLError(m.ssl.SSLEOFError('EOF')), m.GitHubReadInterrupted),
                 ('GET', TimeoutError('read timed out'), m.GitHubReadInterrupted),
                 ('GET', ConnectionResetError(), m.GitHubReadInterrupted),
                 ('GET', m.urllib.error.URLError(m.ssl.SSLCertVerificationError()), m.urllib.error.URLError),
                 ('POST', TimeoutError('read timed out'), TimeoutError),
                 ('PATCH', ConnectionResetError(), ConnectionResetError)]
        for code, expected in ((401, m.Attention), (429, m.QuotaWait), (503, m.GitHubReadInterrupted)):
            cases.append(('GET', m.urllib.error.HTTPError('url',code,'unavailable',{},None),expected))
        for method, error, expected in cases:
            with self.subTest(method=method, error=error):
                request = github.opener.return_value.open = Mock(side_effect=error)
                with self.assertRaises(expected):
                    github.request(method, '/issues')
                request.assert_called_once()


if __name__ == '__main__':
    unittest.main()
