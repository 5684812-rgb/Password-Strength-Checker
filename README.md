# Password Shield — Password Strength Checker

A beginner-friendly cybersecurity awareness capstone project. It evaluates basic password characteristics in the browser and provides educational suggestions.

## Features
- Public cybersecurity landing page shown before login or registration
- Landing-page calls to action for login and registration
- Responsive hero section, feature cards, and project introduction
- User registration and login screens
- Browser-only demo accounts with salted PBKDF2 password hashes
- Login session and logout
- Password show/hide control
- Character and length checklist
- Simple strength estimate and improvement suggestions
- Random sample password generator
- Responsive layout

## How to run
1. Keep `index.html`, `style.css`, and `script.js` in the same folder.
2. Open the project folder in Visual Studio Code.
3. Run `index.html` using the VS Code Live Server extension (recommended), or another localhost server.
4. On the homepage, choose **Get started** to register or **Log in** if you already have a demo account.
5. Use a made-up sample password in the checker.

Secure browser cryptography generally requires a secure context such as `localhost` or HTTPS.

## Important authentication limitation
The registration/login feature is a front-end demonstration only. Account records (email, display name, salt and derived password hash) are stored in the browser's `localStorage`; the current login session is stored in `sessionStorage`. Passwords are not stored as plain text, but users can inspect or modify browser storage, clear accounts, or bypass client-side checks. This is NOT secure production authentication and does not provide server-side identity verification, account recovery, rate limiting, or cross-device accounts.

For a real application, implement authentication on a backend or use a trusted identity provider. Store password hashes using a modern server-side password-hashing algorithm (such as Argon2id) and use secure, HttpOnly, SameSite cookies over HTTPS.

## Privacy
The password entered into the strength checker is analyzed locally and is not saved or sent to a server. Demo account data is stored locally in the browser as described above. Do not use a real or reused password in this project.

## Important limitation
The strength label is a simple educational estimate based on a small checklist. It is not a professional password-auditing system and does not guarantee account security.


## Updated launch instructions
1. Keep `index.html`, `style.css`, and `script.js` together in the same folder.
2. Open the folder in Visual Studio Code.
3. Start the page with the Live Server extension (or another localhost server). Do not rely on opening the file directly with `file://`, because browser cryptography may be unavailable there.
4. On the public homepage, select **Get started** to register or **Log in** to sign in. Successful registration signs you in and opens the password checker automatically. Successful login opens the same checker.
5. Use the **Back to home** link on the authentication screen to return to the landing page.

If an older broken version was previously opened, refresh the page after replacing all three files. Demo accounts are stored in that browser's local storage; registering with an email that already exists will show an error.
