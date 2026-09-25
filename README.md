# زجاجة رقمية

A public sea of letters. You write what is hard to say, throw the bottle, and a stranger finds it. They do not reply. They write the next letter for someone else.

No accounts. The shore keeps a journal on this device: what you threw, what you found, and whether your bottle was opened. Who opened it stays hidden.

## Run

```bash
npm install
npm run dev
```

Open the app at the address Vite prints. Without `DATABASE_URL`, letters live in a local PGLite database and reset when that process stops. Set `DATABASE_URL` to a Postgres connection string to keep the sea.
