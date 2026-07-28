export interface AuthSession {
  user: { id: string; email: string };
  token: string;
}

export async function signUp(
  email: string,
  password: string,
  caregiverName?: string,
  patientName?: string,
  homeAddress?: string,
  passcode?: string
): Promise<{ success: boolean; user: { id: string; email: string }; token: string; pairingCode: string }> {
  const response = await fetch("/api/auth/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, caregiverName, patientName, homeAddress, passcode }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "Signup failed.");
  }
  return data;
}

export async function signIn(
  email: string,
  password: string
): Promise<{ success: boolean; user: { id: string; email: string }; token: string; pairingCode: string }> {
  const response = await fetch("/api/auth/signin", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "Invalid email or password.");
  }
  return data;
}

export async function setupDevice(code: string): Promise<{ success: boolean; userId: string; token: string; state: any }> {
  const response = await fetch("/api/device/setup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "Failed to setup device connection.");
  }
  return data;
}

export async function onboardState(
  token: string,
  userId: string,
  patientName: string,
  homeAddress: string
): Promise<void> {
  const response = await fetch("/api/state/onboard", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
      "x-user-id": userId,
    },
    body: JSON.stringify({ patientName, homeAddress }),
  });

  if (!response.ok) {
    const errText = await response.json();
    console.warn("Onboarding state creation failed:", errText.error || "Failed to initialize profile.");
  }
}
