---
name: app-tester
description: Automates application testing by generating comprehensive test plans, executing unit/integration/E2E tests, and producing detailed reports in both human-readable and machine-parsable (AI-ready) formats. Use when you need to verify the functionality of both frontend (Next.js) and backend (Node.js/TypeScript) components, especially after major architectural changes.
---

# App Tester

The `app-tester` skill is designed to handle the end-to-end testing lifecycle, from discovery to final reporting. It focuses on ensuring that both the frontend and backend are robust, well-integrated, and free of regressions.

## Workflow: The Testing Lifecycle

Follow these steps to fully test the application:

### Step 1: Discovery & Research
Analyze the codebase to identify critical testable areas:
- **Backend**: API routes (`backend/src/routes/*.ts`), database schemas (`backend/src/db/schema.ts`), and middleware.
- **Frontend**: Pages (`frontend/src/app/**/page.tsx`), key UI components (`frontend/src/components/*.tsx`), and state management (`frontend/src/store/*.ts`).
- **External Dependencies**: AI API usage, database connections, and third-party libraries.

### Step 2: Strategic Planning & Action Plan
Based on the discovery, generate two core documents:
1.  **Test Plan**: Define the scope, scenarios (see [test_scenarios.md](references/test_scenarios.md)), and success criteria for Unit, Integration, and E2E tests.
2.  **Action Plan**: Provide a concrete list of commands (e.g., `npm run test`, `npx playwright test`) and setup steps required to execute the tests.

### Step 3: Execution & Validation
Execute the action plan. This involves:
- Running automated test suites.
- Manually verifying edge cases if automation is not fully available.
- Capturing logs, error messages, and performance metrics.

### Step 4: Detailed Reporting
Produce the final report using the [report_template.md](assets/report_template.md).
- **Human-Readable Summary**: A high-level overview of passed/failed tests, issues found, and recommendations.
- **AI-Ready Metadata**: A structured JSON block containing metrics and issue IDs for subsequent automated analysis.

## Resources

- **`references/test_scenarios.md`**: Blueprints for common testing patterns (API validation, DB CRUD, user flows).
- **`assets/report_template.md`**: The standard format for dual-format testing reports.
