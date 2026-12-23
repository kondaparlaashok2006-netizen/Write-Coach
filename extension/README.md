# WriteCoach browser extension

Check the writing you select on any web page — an email draft, a discussion post, an assignment — without leaving the tab. The popup sends the text to **your own WriteCoach server** and shows the corrected text, each change with its explanation, and the writing scores.

The extension holds no API key and stores nothing except the server address you choose. The AI key stays in `server/.env`, exactly as with the web app.

## Load it (Chrome or Edge)

1. Start the WriteCoach server first (`cd ../server && python app.py`). By default it runs at `http://localhost:5000`.
   - If you changed `PORT` in `server/.env`, open the extension's **Server settings** and enter the address you use.
2. Open `chrome://extensions` (Chrome) or `edge://extensions` (Edge).
3. Turn on **Developer mode**.
4. Click **Load unpacked** and choose this `extension` folder (`writecoach/extension`).
5. Pin **WriteCoach** to the toolbar if you like.

## Use it

1. On any page, select a sentence or a paragraph.
2. Click the WriteCoach icon in the toolbar.
3. Press **Use selected text** — or paste or type text into the box.
4. Press **Check my writing**. You get:
   - the writing score and the grammar, clarity and vocabulary scores,
   - the corrected text,
   - each change as `original → fix`, with its type and a short explanation.
5. Press **Open WriteCoach in a tab** to continue in the full app (accept or reject changes, history, quiz from your mistakes, and more).

## What it asks for

| Permission | Why |
| --- | --- |
| `activeTab` + `scripting` | Read the text you selected on the page where you opened the popup. Nothing is read until you click **Use selected text**. |
| `storage` | Remember the server address you enter in Server settings. |
| `http://localhost/*`, `http://127.0.0.1/*` | Send the text to your local WriteCoach server. |
| Optional `http(s)://*/*` | Only if you save a server address that is not on your computer — the extension asks for permission for that one site at that moment. |

The extension does not run in the background, does not read pages on its own, and sends nothing anywhere except the server address you set. Pages such as `chrome://` and the browser's extension store block selection reading; paste the text instead.

## Notes

- Checks use the **Formal** style and **English** explanations (the app's defaults). For other modes, languages or tools, use the web app.
- In demo mode (`LLM_MOCK=1` on the server) the popup shows the server's sample answers and says so in a yellow note.
- There is no build step: the folder is the unpacked extension. If you edit `popup.js` or `popup.html`, press the reload icon on the extension card in `chrome://extensions`.
