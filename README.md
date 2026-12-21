# ApartMates

**Find the flat. Meet the flatmates.** Match. Choose. Belong.

ApartMates (formerly ApartMates) is a flatshare platform in France where every room shows who already lives there, and how well you would get along with them before you apply. First pilot: ESSEC students in Cergy, January 2027. Paris next.

Live: https://areebamoazam0-maker.github.io/homemates/ (the address keeps the old name so existing links keep working)

Built by Areeba Moazam and Marianne Sirgy (MSc Entrepreneurs, ESSEC CentraleSupélec) for the Digital Prototyping course.

## Critical path

1. A tenant creates an account and answers 8 questions (age, city, budget, move-in, tidiness, daily rhythm, guests, smoking).
2. They browse rooms, sorted by match, with a match % on each.
3. They open a room and see their overall match plus, per current flatmate, a score and the reasons why.
4. They apply. The landlord gets the application in an inbox with the score and lifestyle answers, and accepts or declines.

## Compatibility score

Per flatmate: tidiness 40%, daily rhythm 35%, guests 25%, times 0.8 if one smokes and the other does not.
Per room: 0.6 × average + 0.4 × weakest flatmate, so one bad fit pulls the score down.
The score never uses age, gender, origin or religion. It is computed in the database (`supabase/schema.sql`), so a browser cannot fake it.

## Stack

| Part | Tool | Cost |
| --- | --- | --- |
| Website | Plain HTML, CSS and JavaScript, no build step | €0 |
| Hosting | GitHub Pages | €0 |
| Database and login | Supabase free plan, EU region | €0 |

## Data and access

- `profiles`, `lifestyle` (quiz answers), `listings`, `flatmates`, `applications`, all with Row Level Security.
- Logged-out visitors can read open listings only.
- Quiz answers are readable only by their owner. Others only get a score and a short summary through database functions.
- Landlords see an applicant's first name, score and lifestyle answers, never age or gender.
- Current flatmates must consent before appearing on a listing.
- `tests/security-test.mjs` checks all of this; latest results in `tests/security-test-results.txt`.

## Run it locally

Open `index.html` through any static server, for example `npx serve .`. The database settings are in `config.js` (the publishable key is meant to be public; security comes from the database rules).
