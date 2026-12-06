import { describe, expect, it } from "vitest";

import { validateEnv } from "./env.mjs";

/**
 * Runs `validateEnv` against a controlled environment and returns the thrown
 * error, or `undefined` when validation passes. `validateEnv` reads and
 * mutates `process.env` directly, so the full environment is snapshotted and
 * restored around each call.
 */
function expectEnvToThrow(env) {
  const saved = { ...process.env };
  try {
    for (const key of Object.keys(process.env)) {
      if (
        key.startsWith("DEVOPNESS_") ||
        key.startsWith("GOOGLE_") ||
        key.startsWith("NEXT_PUBLIC_")
      ) {
        delete process.env[key];
      }
    }
    Object.assign(process.env, env);
    try {
      validateEnv();
      return undefined;
    } catch (error) {
      return error;
    }
  } finally {
    process.env = saved;
  }
}

const validEnv = {
  DEVOPNESS_ENVIRONMENT: "dev",
  DEVOPNESS_COMMUNITY_SUPPORT: "https://community.devopness.com",
  DEVOPNESS_GITHUB_CONTACT: "https://github.com/devopness/devopness",
  DEVOPNESS_URL_DISCORD: "https://discord.gg/devopness",
  DEVOPNESS_URL_ICONS: "https://icons.devopness.com",
  DEVOPNESS_URL_IMAGES: "https://images.devopness.com",
  DEVOPNESS_URL_LINKEDIN: "https://www.linkedin.com/company/devopness",
  DEVOPNESS_URL_SITE: "https://www.devopness.com",
  DEVOPNESS_URL_SIGNUP: "https://app.devopness.com/signup",
  DEVOPNESS_URL_WEB_APP: "https://app.devopness.com",
  DEVOPNESS_URL_YOUTUBE: "https://www.youtube.com/@devopness",
};

describe("validateEnv", () => {
  it("does not throw for a valid environment", () => {
    expect(expectEnvToThrow(validEnv)).toBeUndefined();
  });

  it("lists each invalid variable with its validation message", () => {
    const error = expectEnvToThrow({
      ...validEnv,
      DEVOPNESS_ENVIRONMENT: "staging",
      DEVOPNESS_URL_SITE: "not-a-url",
    });

    expect(error).toBeDefined();
    const message = error.message;
    expect(message).toContain("Invalid environment variables");
    expect(message).toContain("DEVOPNESS_ENVIRONMENT");
    expect(message).toContain('Invalid option: expected one of "dev"|"PROD"');
    expect(message).toContain("DEVOPNESS_URL_SITE");
    expect(message).toContain("Invalid URL");
    expect(message).not.toContain("[object Object]");
  });

  it("reports the missing Google Tag Manager configuration in production", () => {
    const error = expectEnvToThrow({
      ...validEnv,
      DEVOPNESS_ENVIRONMENT: "PROD",
    });

    expect(error).toBeDefined();
    const message = error.message;
    expect(message).toContain("GOOGLE_TAG_MANAGER_ID");
    expect(message).toContain("Required in production environment");
    expect(message).not.toContain("[object Object]");
  });
});
