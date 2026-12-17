<div align="center">

# ZipZip Vault

**Secure file storage and sharing platform**

A full-stack web application for uploading, organizing, and sharing files with private access controls and revocable public links.

[![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Express](https://img.shields.io/badge/Express-000000?logo=express&logoColor=white)](https://expressjs.com)
[![Prisma](https://img.shields.io/badge/Prisma-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org)

[**Live Demo**](https://zipzipvault.vercel.app) · [**Repository**](https://github.com/Bshuvo/ZipZip_Vault)

</div>

---

## Try the Demo

1. Open [zipzipvault.vercel.app](https://zipzipvault.vercel.app).
2. Sign in with the demo account below, or register your own.

| Email | Password |
|---|---|
| `abc@gmail.com` | `abc12345` |
| `admin@gmail.com` | `admin@gmail.com` |

> This is a shared public account. Please do not upload personal or sensitive files.

## Table of Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Getting Started](#getting-started)
- [Security](#security)
- [Author](#author)

## Features

- **Authentication:** user registration and sign-in
- **File management:** upload and manage files, organized into folders
- **Private sharing:** share files with other registered users
- **Public links:** token-based links with expiration dates and revocation
- **Private storage:** files are kept in a private cloud storage bucket
- **Audit logging:** a record of activity in the application

## Screenshots

| Create Account | Login |
|:---:|:---:|
| ![Create account page](screenshots/one.png) | ![Login page](screenshots/two.png) |
| **Dashboard** | **Folders** |
| ![Dashboard](screenshots/three.png) | ![Folder management](screenshots/fivee.png) |
| **File Sharing** | |
| ![File sharing](screenshots/fourr.png) | |

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | PostgreSQL (Neon), Prisma ORM |
| Authentication | Better Auth |
| File storage | Supabase Storage (S3-compatible) |
| Deployment | Vercel (frontend), Render (backend) |

## Architecture

```mermaid
flowchart TD
    U[User] --> C["React + TypeScript client<br/>(Vercel)"]
    C --> A["Express.js REST API<br/>(Render)"]
    A --> D[("PostgreSQL<br/>(Neon)")]
    A --> S[("File storage<br/>(Supabase)")]
```

## Getting Started

### Prerequisites

- Node.js 20 or later
- npm
- A PostgreSQL database
- A Supabase project with an S3-compatible storage bucket

### 1. Clone the repository

```bash
git clone https://github.com/Bshuvo/ZipZip_Vault.git
cd ZipZip_Vault
```

### 2. Configure the backend

```bash
cd server
npm install
```

Create a `.env` file in the `server` directory:

```env
# Database
DATABASE_URL=

# Authentication
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=

# Frontend origin
CLIENT_ORIGIN=http://localhost:5173

# Storage
S3_ENDPOINT=
S3_REGION=
S3_ACCESS_KEY_ID=
S3_SECRET_ACCESS_KEY=
S3_BUCKET=
```

> **Note:** Never commit real credentials to version control.

### 3. Set up the database and start the API

```bash
npx prisma generate
npx prisma migrate deploy
npm run dev
```

### 4. Start the frontend

In a second terminal, from the project root:

```bash
cd client
npm install
npm run dev
```

The application will be available at `http://localhost:5173`.

## Security

- Authentication is handled by Better Auth.
- Files are stored in a private Supabase Storage bucket.
- Public sharing uses token-based links that support expiration and revocation.

## Author

**Bshuvo** · [GitHub](https://github.com/Bshuvo)

---


