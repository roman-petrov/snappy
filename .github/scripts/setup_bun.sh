setup_bun() {
  local version
  version="$(tr -d '[:space:]' < .bun-version)"
  export PATH="${HOME}/.bun/bin:${PATH}"

  if command -v bun &>/dev/null && [[ "$(bun --version)" == "${version}" ]]; then
    echo "✅ Bun already installed: $(bun --version)"
    return
  fi

  echo "📦 Installing Bun ${version}..."
  curl -fsSL https://bun.sh/install | bash -s "bun-v${version}"
  export PATH="${HOME}/.bun/bin:${PATH}"
  echo "✅ Bun installed: $(bun --version)"
}
