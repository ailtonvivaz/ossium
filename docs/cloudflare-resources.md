# Cloudflare resources

Ossium runs as a Cloudflare Worker. The current binding names and environment selection are defined in [`wrangler.jsonc`](../wrangler.jsonc). The application uses `ASSETS`, `VINEXT_KV_CACHE`, `IMAGES`, `HYPERDRIVE`, and `STATE`.

The committed production and preview resource identifiers belong to the existing Ossium Cloudflare account. Contributors deploying a separate instance must replace them with resources in their own account. Runtime credentials belong in Cloudflare secrets, not in this file or a committed environment file.

The app no longer uses payment, Selfbot, alert, or scheduled Workflow resources. Existing remote resources may still exist until an operator removes them; inspect usage before deleting any remote resource.
