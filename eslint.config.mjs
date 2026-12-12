import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist/**", "node_modules/**", "state.json"] },
  { files: ["**/*.ts"], extends: [tseslint.configs.recommended] },
);
