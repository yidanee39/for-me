// 서비스 이름이 정해지면 여기와 index.html의 제목, 메일 함수의 MAIL_NAME을 바꿔요.
export const APP_NAME = "미래의 나에게";

// 여는 시간을 따로 고르지 않았을 때의 기본값(한국 시간)
export const DEFAULT_TIME = "17:00";
// 여는 시간의 간격(분)
export const TIME_STEP = 10;
// 봉인할 수 있는 최대 기간. 001_init.sql의 seal_letter()와 함께 고쳐요.
export const MAX_MONTHS = 6;
// 메일·카톡 알림 발송 설정(README의 '도착 알림')이 끝나면 true로 바꿔요. 그 전에는 고를 수 없어요.
export const NOTICE_READY = false;
export const MAX_BODY = 3000;
export const MAX_NAME = 20;
