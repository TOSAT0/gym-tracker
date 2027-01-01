# Gym

A personal web app for tracking gym workouts. It is used on a phone, works offline and has an Italian interface.

- Workout plans with rep ranges, loads and rest times.
- Guided workouts, one set at a time, with rest timers.
- Workout history, load charts and weekly sets per muscle.
- Suggestions on when to increase the load.
- Machines of any brand, each with its own exercises and settings.
- Optional online backup, protected by a password.

Built with React, TypeScript and Vite. Data is stored on the device in IndexedDB.

## Development

Requires Node.js 22.

    npm install
    npm run dev

`npm run build` checks types and creates the production build in `dist`. `npm test` runs the tests and `npm run lint` checks the code style.

## Run your own copy

Each copy has its own hosting and its own database, so nobody shares data with anyone else. The free plans of Vercel and Neon are enough for one person.

Without a database, follow only steps 1 and 3 and leave out the environment variable: the app works and keeps everything on the device.

1. Fork this repository on GitHub.
2. Create a project on [Neon](https://neon.com), open its SQL Editor and run the contents of `server/schema.sql` once. Then click **Connect** and copy the connection string, with connection pooling on.
3. On [Vercel](https://vercel.com/new), import your fork. Add an environment variable named `DATABASE_URL` with the connection string as its value, for the Production environment only, then deploy. If you add it later, redeploy for it to take effect.
4. Open the address of your app right away, go to Impostazioni > Copia online and choose a password. **The first person to open that page chooses it**, so do not share the address before this step.
5. On Android, open the address in Chrome and install the app from the browser menu. On any other device, enter the same password to get your data.

Keep the connection string private: it gives full access to your data. Never commit it; files starting with `.env` are already ignored by Git.

The functions run in Frankfurt (`fra1`). If your database is in another region, change `regions` in `vercel.json` to one close to it.

To reset a forgotten password when no device is connected any more, run `delete from access; delete from devices;` in the SQL Editor and choose a new one in the app. Your data stays.

## Starting data

A new installation includes a list of machines and exercises and two example plans without loads. They are in `src/data/presets.ts` and `src/data/presetPlans.ts`.

Machine names and brands belong to their owners. This project is not affiliated with them.

## License

The code is under the [MIT License](LICENSE), except for the muscle figure.

The muscle figure in `src/components/bodyShapes.ts` is a modified version of the muscle map by [Humanome](https://humanome.co/muscle-map), from Z-Anatomy and BodyParts3D. It is licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), and modified versions must keep the credit and the same license. See `public/licenze.txt`.
