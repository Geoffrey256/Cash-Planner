<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## App architecture
- Keep the shared AppShell around the root Outlet so signed-out users never mount financial queries.
- Clear React Query data when the session owner changes to prevent cross-account cached records.
- Use typed query and mutation helpers in src/lib for all finance pages; surface read errors instead of presenting empty totals.
- Load financial lists in stable pages until exhausted so totals never silently stop at the API row cap.
- Repayment balance changes belong in the database trigger, not a second browser save, to remain atomic.
- Keep each domain in its own table and scope every record to its owner; linked payments must share the parent owner.
- Keep UGX display formatting and recurring-frequency calculations in shared helpers for consistency.
- Store household purchases as expense entries shared by Household and Cash out; keep household funding separate as internal transfers so reports never count it as spending.
- Build period exports from the same typed report calculations as the screen, and prepare PDFs before download clicks to preserve mobile file sharing.
