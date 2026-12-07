# Minnie Santa 🎅🏻🎀

A magical Christmas surprise from Minnie Design: welcome screen, name screen, six Christmas doors, numbered Arabic messages, and a final "You get it?" question. When a visitor taps **YES ❤️**, you get an email with their name, door, message number, the exact Arabic message, and the time. **NO 🙈** does nothing.

## Project structure

```
minnie-santa/
├── index.html          Page structure
├── styles.css          Design, animations, responsive layout
├── app.js              Flow, doors, sound, snow, YES submission
├── data/messages.json  Door titles + Arabic messages (single source of truth)
├── api/submit.js       Serverless function that sends the email (Resend)
├── assets/minnie.jpg   ← PUT HER PHOTO HERE
├── vercel.json, package.json, .env.example, .gitignore
```

## 1. Add Minnie's photo (required)

Save the photo **exactly as `assets/minnie.jpg`** (a `.png`, `.jpeg` or `.webp` named `minnie` also works). The image is shown as-is: it is only cropped to a portrait frame, never edited or filtered.

## 2. Set up email (Resend, free plan is enough)

1. Create an account at <https://resend.com>. **Sign up with `mirnammohamed2@gmail.com`**.
2. Go to **API Keys → Create API Key** and copy it (starts with `re_`).
3. That is all you need to start. Without a verified domain, Resend only delivers to the email you signed up with, which is exactly your address, so it works out of the box with the default sender `onboarding@resend.dev`.
4. Optional, for a branded sender: verify your own domain in Resend → Domains, then set `FROM_EMAIL` to something like `Minnie Santa <hello@yourdomain.com>`.

The first email may land in Spam, so mark it "Not spam" once.

## 3. Deploy to Vercel (free)

**Option A: GitHub (easiest)**
1. Put this folder in a new GitHub repository.
2. Go to <https://vercel.com> → **Add New → Project** → import the repo → keep the defaults (no build command needed).
3. Before clicking Deploy, open **Environment Variables** and add:
   - `RESEND_API_KEY` = your key
   - `TO_EMAIL` = `mirnammohamed2@gmail.com`
   - (optional) `FROM_EMAIL`, `TIMEZONE`
4. Click **Deploy**.

**Option B: Vercel CLI**
```
npm i -g vercel
cd minnie-santa
vercel            # follow the prompts
vercel env add RESEND_API_KEY
vercel env add TO_EMAIL
vercel --prod
```

If you add or change environment variables after deploying, **redeploy** so they take effect.

## 4. Your public link

When the deployment finishes, Vercel shows a URL like `https://minnie-santa.vercel.app`. That is your public link. You can rename it in **Project → Settings → Domains** or connect your own domain there.

## 5. Test it

Open the link, go through the journey, and tap **YES ❤️**. You should see the success animation and receive the email within seconds. If something fails, the visitor sees a friendly message and can tap again. Retries reuse an idempotency key, so one visit never produces two emails.

Check **Vercel → Project → Logs** for errors. The usual causes are a missing `RESEND_API_KEY` or an unverified sender or recipient.

## Security notes

- The API key lives only in server environment variables and never reaches the browser.
- The server looks up the door title and Arabic message itself from `data/messages.json`, so the email always has the exact text and visitors cannot inject their own.
- All visitor text is HTML-escaped in the email.

## Editing messages

Edit `data/messages.json`. The website and the email both read from it. Keep the file as valid JSON (UTF-8).

## Local testing

`npm i -g vercel`, create `.env.local` from `.env.example`, then run `vercel dev`. Opening `index.html` directly works for the visuals, but the YES email needs the serverless function.
