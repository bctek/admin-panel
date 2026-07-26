module.exports = {
  apps: [
    {
      name: "admin-panel-dev",
      script: "npm",
      args: "run dev",
      cwd: "./",
      watch: false, // Vite handles its own watching, PM2 watching can conflict
      env: {
        NODE_ENV: "development",
      }
    }
  ]
};
