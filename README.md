# RTC Reward Action

A GitHub Action that automatically awards **RTC tokens** for merged pull requests.

## Usage

```yaml
name: Reward with RTC
on:
  pull_request:
    types: [closed]

jobs:
  reward:
    if: github.event.pull_request.merged == true
    runs-on: ubuntu-latest
    steps:
      - uses: CHY9213/rtc-reward-action@v1
        with:
          node-url: https://50.28.86.131
          amount: 5
          wallet-from: project-fund
          admin-key: ${{ secrets.RTC_ADMIN_KEY }}
```

## Inputs

| Input | Required | Description |
|-------|----------|-------------|
| node-url | yes | RustChain node RPC URL |
| amount | yes | RTC amount to award |
| wallet-from | yes | Source wallet name |
| admin-key | yes | Admin private key |
| dry-run | no | Dry run mode (default: false) |

## Contributor Wallet

Add `wallet: your-rtc-address` to your PR description.
