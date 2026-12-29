const testCookieStore = new Map();

export function setTestCookie(name, value) {
  if (value === null || value === undefined) {
    testCookieStore.delete(name);
  } else {
    testCookieStore.set(name, String(value));
  }
}

export function clearTestCookies() {
  testCookieStore.clear();
}

export async function cookies() {
  return {
    get(name) {
      if (!testCookieStore.has(name)) return undefined;
      return { name, value: testCookieStore.get(name) };
    },
    getAll() {
      return Array.from(testCookieStore.entries()).map(([name, value]) => ({
        name,
        value,
      }));
    },
    has(name) {
      return testCookieStore.has(name);
    },
  };
}

export async function headers() {
  return new Headers();
}
