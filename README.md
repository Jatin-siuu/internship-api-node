# Internship Board REST API (Node.js + Express + SQLite)

A RESTful API for managing internship records with input validation, filtering, pagination, and persistent SQLite storage.

## Tech Stack
- **Runtime:** Node.js
- **Framework:** Express
- **Database:** SQLite (`sqlite3`)

## Setup & Run Locally

1. Clone the repository and enter the folder:
   ```bash
   git clone [https://github.com/Jatin-siuu/internship-api-node.git](https://github.com/Jatin-siuu/internship-api-node.git)
   cd internship-api-node
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the server (automatically creates `internships.db` and loads `seed.json` on first run):
   ```bash
   node server.js
   ```
4. The API runs at `http://localhost:3000`.

## Project Files
- `server.js` — Express API server, validation logic, and SQLite persistence
- `schema.sql` — SQLite table definition for `internships`
- `seed.json` — Initial 5 sample internship records (`INT-101` to `INT-105`)
- `package.json` — Project metadata and dependencies

## Data Model

| Field | Type | Constraints |
| :--- | :--- | :--- |
| `id` | `string` | Required, unique primary key (e.g., `INT-101`) |
| `title` | `string` | Required, non-empty |
| `domain` | `string` | Required, non-empty |
| `mode` | `string` | Required (`Remote`, `Hybrid`, `On-site`) |
| `location` | `string` | Required, non-empty |
| `skills` | `string[]` | Required array of strings |
| `openings` | `integer` | Required, non-negative integer (`>= 0`) |

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Health check |
| `GET` | `/internships` | List internships (supports `domain`, `mode`, `q`, `page`, `limit`) |
| `GET` | `/internships/:id` | Get a single internship by ID |
| `POST` | `/internships` | Create a new internship record |
| `PUT` | `/internships/:id` | Update an existing internship record |
| `DELETE` | `/internships/:id` | Delete an internship record |

## API Examples

### 1. List Internships (with Filtering & Pagination)
```bash
curl "http://localhost:3000/internships?mode=Remote&page=1&limit=2"
```
**Response (`200 OK`):**
```json
{
  "data": [
    {
      "id": "INT-101",
      "title": "Frontend Intern",
      "domain": "Full Stack Development",
      "mode": "Remote",
      "location": "India",
      "skills": ["HTML", "CSS", "JavaScript"],
      "openings": 3
    },
    {
      "id": "INT-103",
      "title": "UI/UX Intern",
      "domain": "UI/UX",
      "mode": "Remote",
      "location": "India",
      "skills": ["Figma", "Research", "Accessibility"],
      "openings": 1
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 2,
    "total": 3,
    "totalPages": 2
  }
}
```

### 2. Get Internship by ID
```bash
curl http://localhost:3000/internships/INT-101
```
**Response (`200 OK`):**
```json
{
  "data": {
    "id": "INT-101",
    "title": "Frontend Intern",
    "domain": "Full Stack Development",
    "mode": "Remote",
    "location": "India",
    "skills": ["HTML", "CSS", "JavaScript"],
    "openings": 3
  }
}
```

### 3. Create Internship
```bash
curl -X POST http://localhost:3000/internships \
  -H "Content-Type: application/json" \
  -d '{
    "id": "INT-106",
    "title": "Backend Intern",
    "domain": "Full Stack Development",
    "mode": "Remote",
    "location": "India",
    "skills": ["Node.js", "Express", "SQLite"],
    "openings": 2
  }'
```
**Response (`201 Created`):** Returns `{ "data": { ... } }`

### 4. Update Internship
```bash
curl -X PUT http://localhost:3000/internships/INT-106 \
  -H "Content-Type: application/json" \
  -d '{ "openings": 4, "mode": "Hybrid" }'
```
**Response (`200 OK`):** Returns `{ "data": { ... } }`

### 5. Delete Internship
```bash
curl -X DELETE http://localhost:3000/internships/INT-106
```
**Response (`200 OK`):**
```json
{
  "deleted": true,
  "id": "INT-106"
}
```

## Status Codes & Errors
- `200 OK` — Successful read, update, or delete
- `201 Created` — New internship created
- `400 Bad Request` — Validation failed (`{ "errors": ["..."] }`)
- `404 Not Found` — Record does not exist (`{ "error": "Internship not found" }`)
- `409 Conflict` — Duplicate `id` on creation (`{ "error": "Internship with this id already exists" }`)
- `500 Internal Server Error` — Unexpected database error
