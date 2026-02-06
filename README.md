# Fastify Banking API

A high-performance, secure, and scalable Banking API built with **Fastify**. This project provides a robust foundation for handling core financial operations, including user authentication, account management, and fund transfers.

---

## 🚀 Features

- **User Management**: Secure registration and login with JWT-based authentication.
- **Account Operations**: Create multiple account types (Savings, Current) and view real-time balances.
- **Transactions**: Atomic fund transfers between accounts with full transaction logging.
- **Validation**: Strict schema-based request/response validation using Ajv.
- **Scalability**: Designed with a plugin-based architecture for easy expansion.

---

## 🛠️ Tech Stack

* **Runtime**: Node.js
* **Framework**: [Fastify](https://www.fastify.io/)
* **Database**: PostgreSQL / MongoDB (via Fastify plugins)
* **Authentication**: `@fastify/jwt`
* **Documentation**: Swagger/OpenAPI support via `@fastify/swagger`

---

## 📋 Prerequisites

Before you begin, ensure you have the following installed:
* **Node.js** (v16.x or later)
* **npm** or **yarn**
* **Database**: Access to a running database instance.

---

## 🔧 Installation & Setup

1. **Clone the repository:**
   ```bash
   git clone [https://github.com/Dibya956/fastify_banking_api.git](https://github.com/Dibya956/fastify_banking_api.git)
   cd fastify_banking_api
   ```
2. **Install dependencies:**
   ```bash
   npm install
   ```
3. **Configure Environment Variables: Create a .env file in the root directory:**
   ```bash
   PORT
   DATABASE_URL
   JWT_SECRET
   ```
4. **Start the server:**
   ```bash
   # Development mode (with hot-reload)
    npm run dev

   # Production mode
    npm start
   ```
