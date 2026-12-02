#!/usr/bin/env bash
# Installe Docker Engine (sans Docker Desktop) dans Ubuntu sous WSL2.
# Usage : bash scripts/install-docker-wsl.sh   (demande le mot de passe sudo)
set -euo pipefail

sudo apt-get update
sudo apt-get install -y ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc

CODENAME="$(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}")"
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu ${CODENAME} stable" \
  | sudo tee /etc/apt/sources.list.d/docker.list >/dev/null

if ! sudo apt-get update; then
  echo "Dépôt Docker indisponible pour '${CODENAME}', repli sur le paquet Ubuntu docker.io"
  sudo rm -f /etc/apt/sources.list.d/docker.list
  sudo apt-get update
  sudo apt-get install -y docker.io docker-compose-v2 || sudo apt-get install -y docker.io docker-compose-plugin
else
  sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
fi

sudo systemctl enable --now docker
sudo usermod -aG docker "$USER"

echo
echo "Docker installé. Ferme et rouvre ton terminal WSL (ou lance : newgrp docker),"
echo "puis vérifie avec : docker run --rm hello-world"
