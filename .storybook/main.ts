import type { StorybookConfig } from "@storybook/react-vite";
const config: StorybookConfig = {
  framework: "@storybook/react-vite",
  stories: ["../src/**/*.stories.tsx"],
  core: { disableTelemetry: true },
  async viteFinal(config) {
    config.plugins = config.plugins?.filter(
      (p) =>
        !p || typeof p !== "object" || !("name" in p) || p.name !== "offline",
    );
    return config;
  },
};
export default config;
