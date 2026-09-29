# World 6 Genetix handoff

AIQuest issues a short lived, single use signed handoff ticket after World 5 is complete. Genetix verifies it, creates or reuses a separate World 6 account, and enforces three total generation actions per AIQuest account. The initial launch counts as one action; each follow up prompt counts as another. Existing Genetix accounts and credits are unchanged.

## Deployment settings

1. Set the same strong `AIQUEST_HANDOFF_SECRET` value on the deployed AIQuest server and Genetix project. The local values are already configured in the ignored environment files. Do not commit the secret.
2. Set AIQuest frontend `VITE_API_URL` to its deployed API origin before building the frontend. The local fallback is `http://localhost:5001`.
3. Deploy the updated AIQuest frontend and server, and the updated Genetix repository. The Genetix database migration `20260927_aiquest_world6` has already been applied to the database configured by the local Genetix `.env`.

The handoff endpoint is `POST /api/genetix/handoff` on AIQuest. Genetix accepts the ticket at `GET /api/aiquest/enter?ticket=...`. Tickets expire after 90 seconds and can only be used once.
