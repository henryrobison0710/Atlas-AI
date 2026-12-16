# Connect Atlas to Ollama (Windows)

Atlas is designed to send AI requests through your own Ollama installation. The Atlas Next.js server talks to Ollama at `http://127.0.0.1:11434`; your browser does not need to connect to Ollama directly.

## 1. Install Ollama

1. Download the official Windows installer from [ollama.com/download](https://ollama.com/download).
2. Run the installer and open the Ollama app.
3. Ollama normally runs in the background and exposes its local API at `http://localhost:11434`.

Windows 10 version 22H2 or newer is listed in Ollama's Windows requirements. Model downloads need additional disk space.

## 2. Download a starter model

Open a new VS Code terminal (PowerShell) and run:

```powershell
ollama pull llama3.2
```

This downloads the Llama 3.2 3B model. It is a relatively small starter model; actual speed depends on your computer's RAM, GPU, and available memory. If the command says `ollama` is not recognized, close and reopen VS Code after installing Ollama. You can also open the Ollama app from the Start menu.

Check that the model is installed:

```powershell
ollama list
```

You should see `llama3.2` in the list.

## 3. Start Atlas

From the Atlas project folder:

```powershell
npm install
npm run dev
```

Open [http://localhost:3000/settings](http://localhost:3000/settings), choose **AI Models**, keep the server address as:

```text
http://127.0.0.1:11434
```

Choose `llama3.2` as the model, then select **Test connection & find models**. Atlas should report that it connected and show the models Ollama has installed.

## 4. Test the assistant

Open the Atlas dashboard and send a simple message such as:

> Hi Atlas. Introduce yourself and tell me what you can help me with.

Atlas sends the message to your selected local model through the Next.js route at `/api/agent`.

## Troubleshooting

- **Could not reach Ollama:** Open the Ollama app. Then try `ollama list` in a new PowerShell terminal.
- **The `ollama` command is not recognized:** Close and reopen VS Code after installing Ollama. If needed, restart Windows.
- **No models are installed:** Run `ollama pull llama3.2` and wait for the download to finish.
- **Model is slow:** Smaller models generally need fewer resources. Close memory-heavy apps; do not assume a larger model will run well without checking your computer's hardware.
- **Port/address issue:** The default local server address is `http://127.0.0.1:11434`. Atlas intentionally restricts this setting to local addresses for safety.

## Current integration boundary

The Ollama chat connection and model discovery are implemented in Atlas. External accounts such as Google, Microsoft, Canvas, Discord, Spotify, and Apple are not connected by Ollama. Those require their own authorization and integration work. Ollama provides the language model; it does not automatically give Atlas web browsing, account access, or permission to take actions.

For official details, see [Ollama for Windows](https://docs.ollama.com/windows), [Ollama Quickstart](https://docs.ollama.com/quickstart), and the [Ollama API documentation](https://docs.ollama.com/api).
