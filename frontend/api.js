async function request(url, method = "GET", data) {
  const response = await fetch(url, {
    method,
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
  let result = null;
  try {
    result = await response.json();
  } catch (error) {
    result = null;
  }
  if (!response.ok) {
    const error = new Error((result && result.error) || "Request failed.");
    error.status = response.status;
    throw error;
  }
  return result;
}
