setup_mise() {
  export PATH="${HOME}/.local/bin:${PATH}"

  if ! command -v mise &>/dev/null; then
    echo "📦 Installing mise..."
    curl -fsSL https://mise.run | sh
    export PATH="${HOME}/.local/bin:${PATH}"
  fi

  echo "✅ mise: $(mise --version)"
  mise install --locked
  eval "$(mise env -s bash)"
  echo "✅ Bun $(bun --version), Node $(node --version)"
}
