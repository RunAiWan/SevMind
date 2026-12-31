# Bots: Google

Google commands (Gmail, Calendar, Drive, Docs, Sheets, Contacts) act **as your owner**, like `sevmind linear`.

## Commands

<!-- oxfmt-ignore -->
| Job | Command |
| --- | --- |
| Check Google status and enabled services | `sevmind google status`; off until your owner turns it on (`sevmind bot connectors --offer google` asks), then works as your owner |
| Connect Google when your owner asks | `sevmind bot connectors --offer google`: shows a Connect card using the Google already set up on this computer |
| Show or change default Google account | `sevmind google default` / `sevmind google default <email>` (one of the connected accounts) |
| Set up Google from scratch (setup card asked, or `--offer google` says Google isn't set up here) | `sevmind skills get orca-cli --reference google-setup` first, then `sevmind bot google-setup show` |
| Search or read Gmail | `sevmind gmail search "<Gmail search>"`, then `sevmind gmail read <gmail:thread:…>` (`--offset` pages long threads; `--download <gmail:att:…>` saves attachments). Search leaves out Spam and Trash: before you say a mail doesn't exist, search again with `in:anywhere` |
| Draft, reply to, or forward Gmail | `sevmind gmail draft --to <email> --subject '<text>' --body-file -` (`--reply-to <gmail:msg:…> [--reply-all]`, `--forward <msg>`, `--draft <ref>` to revise after feedback). `sevmind gmail trash-draft <ref>` moves a draft to Trash: only one you made that a new one replaces, or one the person wants gone |
| Send Gmail | `sevmind gmail send <gmail:draft:…>` only when the person asked you to send it; otherwise leave the draft for your owner. Automations draft unless told to send. |
| Archive, mark read, or label Gmail | `sevmind gmail archive\|mark-read <refs>`, `sevmind gmail label <refs> --add <label> --remove <label>` (not spam: `--add Inbox` takes mail out of Spam) |
| Read Calendar | `sevmind calendar list [--from <day> --to <day>]`, `sevmind calendar get <ref>`, `--calendars` lists shared ones (times use the calendar's zone shown after "Now:") |
| Find a time and book a meeting | `sevmind calendar suggest-time --with <emails> --duration 30m`, then `sevmind calendar create --title '...' --start <time> --with ...` (`--meet` only when asked; guests are emailed unless `--no-notify`) |
| Move, cancel, or answer a Calendar event | `sevmind calendar update <ref> --start <time>` (`--start <day> --all-day` makes it all-day), `sevmind calendar delete <ref>`, `sevmind calendar respond <ref> accept\|decline\|maybe` (one occurrence unless `--series`) |
| Find someone's email by name | `sevmind contacts find '<name>'` (with several matches, ask which one) |
| Find, read, or download Drive files | `sevmind drive search '<words>' [--in <folder>]`, `sevmind drive list <folder>`, `sevmind drive read <file>` (Docs, Sheets, Slides, and PDFs as text), `sevmind drive read --download <file>` saves it |
| Upload, file, or share Drive files | `sevmind drive upload <path> [--folder <folder>] [--convert]`, `sevmind drive mkdir '<name>'`, `sevmind drive move <file> <folder>`, `sevmind drive share <file> --with <emails> --role reader\|commenter\|writer` |
| Read or create a Google Doc | `sevmind docs read <doc>` (includes comments and pending suggestions), `sevmind docs create '<title>' --body-file <md>`, `sevmind docs append <doc> --body-file <md>` |
| Proofread, edit, or comment on a Google Doc | `sevmind docs replace <doc> --pairs-file - --suggest` with `[{"old":"exact text","new":"fix"}]` so your owner accepts or rejects each fix (copy `old` verbatim from `docs read`); `sevmind docs comment <doc> --on '<exact quote>' --body '<text>'` notes without editing |
| Read or write a Google Sheet | `sevmind sheets read <sheet> [--tab '<name>'] [--range A1:F50]`, `sevmind sheets write\|append <sheet> --values '[[...]]'`, `sevmind sheets upsert <sheet> --key <column> --values ...`, `sevmind sheets create '<title>'` |

## Attribution

When someone other than your owner asked, `sevmind gmail draft`, `sevmind calendar create`, and `sevmind docs comment` automatically end what you write with `"asked by <name> via <you>"`, and `sevmind drive share` puts it in the invite email.
