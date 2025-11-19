You'll need to deploy this as a Worker in your Cloudflare dashboard. 
Add the following secrets via wrangler secret put or the dashboard (under Worker > Settings > Variables > Secrets)

API_TOKEN: Your Cloudflare API token (must have Zero Trust edit permissions).
ACCOUNT_ID: 1b2025eb6efdummy8d129130f3007shr (Dummy ID)

If you are using the Command line, the commands are given below,
_wrangler secret put API_TOKEN
wrangler secret put ACCOUNT_ID_

Testing:
Deploy the script and visit the Worker URL. The table should now show the devices with a delete button next to it. This can be automated as well for a bulk delete to run on regular intervals using Cronjob.

