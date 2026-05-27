const core = require('./node_modules/@actions/core');
const github = require('./node_modules/@actions/github');

async function run() {
  try {
    const nodeUrl = core.getInput('node-url', { required: true });
    const amount = core.getInput('amount', { required: true });
    const walletFrom = core.getInput('wallet-from', { required: true });
    const adminKey = core.getInput('admin-key', { required: true });
    const dryRun = core.getInput('dry-run') === 'true';

    const pr = github.context.payload.pull_request;
    if (!pr || !pr.merged) {
      core.setFailed('This action only runs on merged PRs');
      return;
    }

    const contributor = pr.user.login;
    let wallet = '';

    const bodyMatch = (pr.body || '').match(/wallet:\s*(\S+)/i);
    if (bodyMatch) {
      wallet = bodyMatch[1];
    }

    if (!wallet) {
      core.warning(`No wallet found for ${contributor}. Payment skipped.`);
      const octokit = github.getOctokit(process.env.GITHUB_TOKEN);
      await octokit.rest.issues.createComment({
        owner: github.context.repo.owner,
        repo: github.context.repo.repo,
        issue_number: pr.number,
        body: `⚠️ No wallet address found. Please add \`wallet: your-rtc-address\` to your PR description to receive ${amount} RTC.`,
      });
      return;
    }

    const https = require('https');
    const url = new URL(nodeUrl);

    const txId = await new Promise((resolve, reject) => {
      const data = JSON.stringify({
        jsonrpc: '2.0', id: 1, method: 'send_transaction',
        params: { from: walletFrom, to: wallet, amount: parseInt(amount), key: adminKey },
      });
      const req = https.request({
        hostname: url.hostname, port: url.port || 443, path: url.pathname || '/',
        method: 'POST', headers: { 'Content-Type': 'application/json' },
      }, (res) => {
        let body = '';
        res.on('data', chunk => body += chunk);
        res.on('end', () => {
          try { resolve(JSON.parse(body).result?.tx_id || body.substring(0, 64)); }
          catch { resolve(body.substring(0, 64)); }
        });
      });
      req.on('error', reject);
      req.write(data);
      req.end();
    });

    core.info(`Sent ${amount} RTC to ${contributor} (${wallet}) — tx: ${txId}`);
    core.setOutput('transaction-id', txId);

    const octokit = github.getOctokit(process.env.GITHUB_TOKEN);
    await octokit.rest.issues.createComment({
      owner: github.context.repo.owner, repo: github.context.repo.repo,
      issue_number: pr.number,
      body: `✅ ${amount} RTC awarded! Transaction: ${txId}`,
    });
  } catch (error) {
    core.setFailed(error.message);
  }
}

run();
