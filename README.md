# WorkNest Backend

WorkNest is a REST API for a job board. Job seekers can search listings, save jobs, apply, and track their applications. Hiring teams can publish jobs, review answers, and update each applicant’s status.

**TypeScript · Node.js · Express 5 · MongoDB · Mongoose · JWT · Brevo · Cloudinary**

[Quick start](#quick-start) · [Configuration](#configuration) · [Postman walkthrough](#postman-walkthrough) · [API reference](#api-reference) · [Troubleshooting](#troubleshooting)

## Quick start

Use Node.js 24, npm, and a running MongoDB instance. The commands below use a local database called `worknest_dev`. If you use Atlas, replace the connection string before starting the server.

```bash
git clone https://github.com/bukolaolafenwa/worknest-backend.git
cd worknest-backend
npm ci
```

Create a file named `.env` beside `package.json`. Start with these settings.

```dotenv
NODE_ENV=development
PORT=3800
MONGODB_URI=mongodb://127.0.0.1:27017/worknest_dev
JWT_SECRET=replace_with_a_random_secret
JWT_EXPIRE=7d
CLIENT_URL=http://localhost:3000
```

Generate a secret and paste the output into `JWT_SECRET`. Keep `.env` out of Git.

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
npm run dev
```

The server starts listening after MongoDB connects. Leave it running and open a second terminal.

```bash
curl http://localhost:3800/
curl http://localhost:3800/api/jobs
```

The first request returns `Welcome to The Worknest API!`. The second reads from MongoDB. On a fresh database, expect the following response.

```json
{
  "success": true,
  "count": 0,
  "jobs": []
}
```

You can browse jobs with this setup. Configure email before registering an account and Cloudinary before creating a job.

### Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Run `src/index.ts` with automatic restart on file changes |
| `npm run build` | Type-check the project and compile TypeScript into `dist/` |
| `npm start` | Run the compiled server from `dist/index.js` |

Development mode uses `--transpile-only`. Run `npm run build` separately to catch type errors.

## Configuration

Add the following values to the same `.env` file as needed. Restart the server after changing them.

```dotenv
# Brevo
BREVO_API_KEY=replace_with_your_brevo_api_key
EMAIL_FROM=verified-sender@example.com
EMAIL_VERIFY_TOKEN_EXPIRE=86400000

# Cloudinary
CLOUDINARY_CLOUD_NAME=replace_with_your_cloud_name
CLOUDINARY_API_KEY=replace_with_your_api_key
CLOUDINARY_API_SECRET=replace_with_your_api_secret
```

| Setting | How WorkNest uses it |
| --- | --- |
| `MONGODB_URI` | Connection string for local MongoDB or Atlas. Use a separate database for testing. |
| `PORT` | API port. Defaults to `3800`. |
| `CLIENT_URL` | Frontend URL used in verification and reset emails. Omit the trailing slash. |
| `JWT_SECRET`, `JWT_EXPIRE` | Signing secret and token lifetime. The default lifetime is seven days. |
| `NODE_ENV` | Setting this to `production` enables the secure flag on the login cookie. |
| `BREVO_API_KEY`, `EMAIL_FROM` | Brevo API key and verified sender for account emails. |
| `EMAIL_VERIFY_TOKEN_EXPIRE` | Verification link lifetime in milliseconds. The default is 24 hours. |
| `CLOUDINARY_*` | Credentials for uploading company logos. |

### First administrator

Public registration creates a `jobseeker`. Only a `super_admin` can create a `job_admin`.

> [!WARNING]
> Review [the Super Admin seeder](src/seeder/superAdmin.ts) before running it. The current version checks `ADMIN_EMAIL` for an existing account but creates users with hardcoded credentials. Do not run it unchanged. Rotate any password previously used from that file.

For a fresh development database, change the seeder to read `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` from `.env`. Validate that all three exist before creating the account. Use the same email for the lookup and creation. Once configured, run the seeder once.

```bash
npm run build
node dist/seeder/superAdmin.js
```

For an existing account, use the change-password or reset-password endpoint. Editing `.env` does not change the password stored in MongoDB.

## Postman walkthrough

Create a Postman environment and set `baseUrl` to `http://localhost:3800`. Use **Body → raw → JSON** unless a request specifies **form-data**. Keep credentials and tokens in local values.

| Variable | Where to get it |
| --- | --- |
| `seekerToken` | The `token` from a verified job seeker’s login |
| `adminToken` | The `token` from the job owner’s login |
| `superToken` | The `token` from a Super Admin login |
| `jobId` | `job._id` after job creation or an `_id` in the public `jobs` array |
| `applicationId` | `application._id` after a successful application |

For protected requests, select **Authorization → Bearer Token** and enter the appropriate variable, such as `{{seekerToken}}`. The API reads the Authorization header even though login also sets a cookie.

### 1. Register and verify a job seeker

Send `POST {{baseUrl}}/api/auth/register`. Replace the email with an inbox you control and set a local `seekerPassword` variable with at least eight characters.

```json
{
  "fullName": "Ada Okafor",
  "email": "ada@example.com",
  "password": "{{seekerPassword}}"
}
```

After a `201` response, open the verification email. If you are testing without a frontend, copy the last segment of the email link into `verificationToken` and send the following request once.

```http
GET {{baseUrl}}/api/auth/verify-email/{{verificationToken}}
```

Send `POST {{baseUrl}}/api/auth/login` with the same email and password.

```json
{
  "email": "ada@example.com",
  "password": "{{seekerPassword}}"
}
```

Save the returned `token` as `seekerToken`. Confirm the account with `GET {{baseUrl}}/api/auth/me`.

### 2. Find or publish a job

If the database already contains jobs, use `GET {{baseUrl}}/api/jobs`, copy a job ID, and continue to step 3.

For a new database, sign in as a Super Admin. To create a separate hiring account, send `POST {{baseUrl}}/api/auth/create-job-admin` with `{{superToken}}`. Choose an admin password with at least eight characters including an uppercase letter, a lowercase letter, and a digit.

```json
{
  "fullName": "Emeka Obi",
  "email": "emeka@example.com",
  "phoneNumber": "+2348000000000",
  "password": "{{adminPassword}}"
}
```

Job admins are verified on creation. Log in with the new account and save its token as `adminToken`.

Send `POST {{baseUrl}}/api/jobs` with `{{adminToken}}`. Choose **Body → form-data**. Use **File** for `companyLogo` and **Text** for every other row. Let Postman set the multipart boundary.

| Field               | Example value                         |
| ------------------- | ------------------------------------- |
| `jobTitle`          | Backend Developer |
| `location`          | Lagos             |
| `jobType`           | Full Time         |
| `jobLevel`          | Senior Level      |
| `salaryMin`         | 300000            |
| `salaryMax`         | 800000            |
| `companyName`       | Example Technologies |
| `companyWebsite`    | https://example.com |
| `companyLogo`       | Select a local image file, up to 10 MiB |
| `jobDescription`    | Build and maintain TypeScript services for a growing recruitment platform. |
| `responsibilities`  | `["Build APIs","Review code","Write tests"]` |
| `requirements`      | `["TypeScript","Express","MongoDB"]` |
| `benefits`          | `["Remote work","Paid leave"]` |
| `applicationQuestions` | `["Why are you interested in this role?","Describe a relevant project you've worked on.","What is your availability to start?"]` |

Use a unique job title, a description of at least 50 characters, and at least three entries each for responsibilities and requirements. Use the three question strings exactly as shown. Save `job._id` from the `201` response as `jobId`.

### 3. Save and apply

Switch back to `{{seekerToken}}`. Send `POST {{baseUrl}}/api/saved-jobs/{{jobId}}` with no body. Check `GET {{baseUrl}}/api/saved-jobs` to see the saved listing.

Read `GET {{baseUrl}}/api/jobs/{{jobId}}` first. Submit one non-empty answer per question in the same order, up to 3,000 characters each.

```http
POST {{baseUrl}}/api/applications/{{jobId}}
Authorization: Bearer {{seekerToken}}
Content-Type: application/json

{
  "answers": [
    "I enjoy building APIs that help people find work.",
    "I built a task manager with Express and MongoDB.",
    "I can start in two weeks."
  ]
}
```

Save `application._id` as `applicationId`. The initial status is `pending`. A second application by the same person for the same job returns `409`.

### 4. Review the application

Use the job owner’s token to retrieve applicants with `GET {{baseUrl}}/api/applications/job/{{jobId}}`. Use the **application ID** to change one applicant’s status.

```http
PATCH {{baseUrl}}/api/applications/{{applicationId}}/status
Authorization: Bearer {{adminToken}}
Content-Type: application/json

{
  "status": "shortlisted"
}
```

Switch back to the seeker’s token and send `GET {{baseUrl}}/api/applications/me`. Confirm that the application now shows `shortlisted`.

## API reference

All paths are relative to the backend URL. Replace `:jobId`, `:id`, and `:token` with actual values. **Manager** means the job admin who created the listing or a Super Admin. **Signed in** includes all three roles.

### Accounts

| Method | Path | Access | Input or action |
| --- | --- | --- | --- |
| GET | `/` | Public | Welcome message |
| POST | `/api/auth/register` | Public | `fullName`, `email`, `password` |
| GET | `/api/auth/verify-email/:token` | Public | Consume the email verification token |
| POST | `/api/auth/login` | Public | `email`, `password` |
| GET | `/api/auth/me` | Signed in | Read the current profile |
| PUT | `/api/auth/profile` | Signed in | Update one or more profile fields |
| PUT | `/api/auth/change-password` | Signed in | `currentPassword`, `newPassword` |
| POST | `/api/auth/forgot-password` | Public | `email` |
| POST | `/api/auth/reset-password/:token` | Public | `newPassword` |
| POST | `/api/auth/logout` | Signed in | Sign out on all devices |
| POST | `/api/auth/create-job-admin` | Super Admin | `fullName`, `email`, `phoneNumber`, `password` |

**Profile fields** include `fullName`, `phoneNumber`, `currentLocation`, `country`, `bio`, `dateOfBirth`, `language`, and `preferredCurrency`. Send strings. The current language and currency options are `English` and `American Dollar`.

**Password recovery** sends verified users a single-use link valid for one hour. A successful forgot-password response does not confirm delivery. Use the last segment of the reset email link as `:token`. Wait at least a minute between requests. Password changes, resets, and logout invalidate earlier Bearer tokens across devices.

### Jobs

| Method | Path | Access | Action |
| --- | --- | --- | --- |
| GET | `/api/jobs` | Public | List jobs, newest first |
| GET | `/api/jobs/search?keyword=Backend` | Public | Search title, description, and company |
| GET | `/api/jobs/filter` | Public | Combine location, type, level, and salary filters |
| GET | `/api/jobs/:id` | Public | Read one listing and its questions |
| POST | `/api/jobs` | Job Admin or Super Admin | Create a listing with a logo |
| PUT | `/api/jobs/:id` | Manager | Send changed fields as JSON or use form-data for a new logo |
| DELETE | `/api/jobs/:id` | Manager | Permanently delete a listing |

```bash
curl -G http://localhost:3800/api/jobs/filter \
  --data-urlencode "location=Lagos" \
  --data-urlencode "jobType=Full Time" \
  --data-urlencode "jobLevel=Senior Level" \
  --data-urlencode "salary=500000"
```

- **Job types** include `Full Time`, `Permanent`, `Contract`, `Part Time`, `Internship`, and `Freelance`.
- **Job levels** include `Entry Level`, `Junior Level`, `Mid Level`, `Senior Level`, `Lead Level`, and `Manager Level`.
- **Salary** uses inclusive matching. A job paying 300000–800000 matches `salary=500000`. Use `minSalary` and `maxSalary` to find overlapping ranges. If supplied, `salary` takes precedence.

### Saved jobs and applications

| Method | Path | Access | Action |
| --- | --- | --- | --- |
| POST | `/api/saved-jobs/:jobId` | Job seeker | Save a listing |
| GET | `/api/saved-jobs` | Job seeker | List your saved jobs |
| DELETE | `/api/saved-jobs/:jobId` | Job seeker | Remove a bookmark |
| POST | `/api/applications/:jobId` | Job seeker | Submit an `answers` array |
| GET | `/api/applications/me` | Job seeker | Track your applications |
| GET | `/api/applications/job/:jobId` | Manager | List applicants for a job |
| PATCH | `/api/applications/:id/status` | Manager | Update one application |

Allowed statuses are `pending`, `reviewing`, `shortlisted`, `accepted`, and `rejected`. Removing a bookmark leaves the application intact. The current application endpoint accepts text answers only.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| MongoDB server selection timeout | Confirm MongoDB is running. For Atlas, check the cluster, connection string, and current IP access list. |
| Registration fails while sending email | Check Brevo credentials and the verified sender. The account may already exist because registration saves it before sending email. |
| Email link opens a missing frontend page | Copy the final token segment into the corresponding API request in Postman. |
| `401` on a protected route | Verify the email, log in again, and send the current Bearer token. |
| `403` on an application or job | Check the user’s role and which admin created the job. |
| `409` when saving or applying | The same user already saved or applied to this job. |
| A browser request fails while Postman works | Check the frontend origin. The current server does not configure cross-origin access. |

## Project structure

| Directory | Responsibility |
| --- | --- |
| [src/index.ts](src/index.ts) | Server startup, middleware, route registration, and error handling |
| [src/routes](src/routes) | HTTP methods, paths, and role checks |
| [src/controllers](src/controllers) | Account, job, application, and saved-job operations |
| [src/models](src/models) | Mongoose schemas, validation, and indexes |
| [src/middleware](src/middleware) | JWT verification and authorization |
| [src/config](src/config) | MongoDB, Brevo, and Cloudinary integration |
| [src/utils](src/utils) | Token generation and email templates |
| [src/seeder](src/seeder) | Initial Super Admin setup |

## Maintainer

[Bukola Olafenwa] https://github.com/bukolaolafenwa · 