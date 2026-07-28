export async function apiPost(url: string, body: any, authSession: { token: string; user: { id: string } } | null): Promise<Response> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (authSession) {
    headers["Authorization"] = `Bearer ${authSession.token}`;
    headers["x-user-id"] = authSession.user.id;
    const pairingOwner = localStorage.getItem("remembr_shared_state_key");
    if (pairingOwner) {
      headers["x-pairing-owner"] = pairingOwner;
    }
  }

  return fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}

export async function apiGet(url: string, authSession: { token: string; user: { id: string } } | null): Promise<Response> {
  const headers: Record<string, string> = {};

  if (authSession) {
    headers["Authorization"] = `Bearer ${authSession.token}`;
    headers["x-user-id"] = authSession.user.id;
    const pairingOwner = localStorage.getItem("remembr_shared_state_key");
    if (pairingOwner) {
      headers["x-pairing-owner"] = pairingOwner;
    }
  }

  return fetch(url, {
    method: "GET",
    headers,
  });
}

export async function apiDelete(url: string, authSession: { token: string; user: { id: string } } | null): Promise<Response> {
  const headers: Record<string, string> = {};

  if (authSession) {
    headers["Authorization"] = `Bearer ${authSession.token}`;
    headers["x-user-id"] = authSession.user.id;
    const pairingOwner = localStorage.getItem("remembr_shared_state_key");
    if (pairingOwner) {
      headers["x-pairing-owner"] = pairingOwner;
    }
  }

  return fetch(url, {
    method: "DELETE",
    headers,
  });
}
