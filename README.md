# Chess coach for the Raspberry Pi AI server

A chess trainer from complete beginner to advanced. It runs in one Docker container next to your existing stack and uses your own local models. Nothing is sent to a cloud service.

| Part | Runs on | Does |
|---|---|---|
| Chess rules, small engine and Stockfish | Your browser (phone or computer) | Opponents, hints, move feedback, game review |
| AI HAT model, `hailo-ollama` on port 8000 | AI HAT+ 2 | The **Local AI** opponent: picks a move and says why |
| `gemma3:4b`, Ollama on port 11434 | The Pi's processor | The coach that answers your questions |
| This container on port 8090 | The Pi | Serves the app, saves progress, passes questions to the models |

## Install

1. Copy the zip file to the Pi 5 from your computer (use your own user name and the Pi's address):

   ```bash
   scp chess-coach.zip YOUR_USER@PI5_IP:~
   ```

2. On the Pi:

   ```bash
   sudo apt install -y unzip
   unzip chess-coach.zip
   cd chess-coach
   docker compose up -d --build
   ```

3. Open `http://PI5_IP:8090`. Your plan starts at **Complete beginner**.

Check both models at `http://PI5_IP:8090/api/status`. Each should say `"ok":true`.

## If a model is not available

The chess, lessons, puzzles and Stockfish work without any model. If one model server fails, the app tries the other one.

- **"cannot connect"**: the container uses the same address as n8n, `host.docker.internal`. Check the services with `systemctl status hailo-ollama ollama`.
- **"none of … is installed"**: list your models with `curl http://localhost:8000/api/tags` and `curl http://localhost:11434/api/tags`. Then copy `.env.example` to `.env`, put the exact name in `HAT_MODELS` or `CPU_MODELS`, and run `docker compose up -d`.
- **The first answer is slow**: the model is being loaded. Later answers start sooner. In the app, **Who answers** lets you switch the coach to the AI HAT for quicker, simpler answers.

## Optional: connect it to the rest of your stack

- **Uptime Kuma**: HTTP(s) monitor, `http://PI5_IP:8090/healthz`
- **n8n**: an HTTP Request node on `http://host.docker.internal:8090/api/summary` returns your stage, next task, finished games and solved puzzles. Use it for a daily Telegram reminder, for example.
- **Homepage** on the Pi 4, inside your AI group:

  ```yaml
  - Chess coach:
      href: http://PI5_IP:8090
      description: Lessons, puzzles and games
      siteMonitor: http://PI5_IP:8090/healthz
  ```

- **Tailscale**: `http://ai-server:8090` also works away from home, if that is this Pi's name.

## Everyday commands (in this folder)

```bash
docker compose logs -f                                             # what it is doing
docker compose up -d --build                                       # update after replacing files
docker compose cp chess:/data/progress.json ./progress-backup.json # back up your progress
docker compose down                                                # stop; progress is kept
```

## Good to know

- There is no login, and one shared progress file. Keep it on your home network or Tailscale; do not open port 8090 on your router.
- Stockfish 19 (lite build, by the Stockfish developers and Nathan Rugg) is included under GPL-3.0: `public/stockfish/LICENSE-GPL3.txt`. Its source is at https://github.com/nmrugg/stockfish.js. The Jost font is under the SIL Open Font License.
