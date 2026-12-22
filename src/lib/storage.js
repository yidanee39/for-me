// 같은 도메인의 다른 프로젝트와 겹치지 않게 모든 키는 for-me: 로 시작해요.
export const STORAGE_PREFIX = "for-me:";

function read(store, key) {
  try {
    const raw = globalThis[store].getItem(STORAGE_PREFIX + key);
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}
function write(store, key, value) {
  try {
    if (value === null) globalThis[store].removeItem(STORAGE_PREFIX + key);
    else globalThis[store].setItem(STORAGE_PREFIX + key, JSON.stringify(value));
  } catch {
    /* 저장소를 못 쓰는 브라우저 */
  }
}

export const readLocal = (key) => read("localStorage", key);
export const writeLocal = (key, value) => write("localStorage", key, value);
// 탭을 닫으면 사라져요. 카카오에 다녀오는 동안만 필요한 값에 써요.
export const readSession = (key) => read("sessionStorage", key);
export const writeSession = (key, value) => write("sessionStorage", key, value);
