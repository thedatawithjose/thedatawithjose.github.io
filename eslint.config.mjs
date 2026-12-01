import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "_next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    ".source-backup/**",
    "node_modules/**",
    "test-results/**",
    "playwright-report/**",
    "audit-report/**",
    // Temporarily exclude explicitly listed, unused modules and separate legacy scripts.
    // See docs/audit/final-implementation-report.md.
    "audit-project-numbers.js",
    "fix-framer-motion.js",
    "components/EnhancedButton.tsx",
    "components/FormSecurityIndicator.tsx",
    "components/ROICalculator.tsx",
    "components/SecurityStatus.tsx",
    "hooks/useFormSubmission.ts",
    "hooks/useIntersectionObserver.ts",
    "hooks/useNavigationWithRetry.ts",
    "lib/form-security.ts",
    "scripts/analyze-bundle.js",
    "scripts/deploy-check.js",
    "scripts/download-backgrounds.js",
    "scripts/download-hero-backgrounds.js",
    "scripts/performance-monitor.js",
    "e2e/performance-audit.spec.ts",
    "e2e/performance-quick.spec.ts",
    "e2e/performance.spec.ts",

  ]),
]);

export default eslintConfig;
