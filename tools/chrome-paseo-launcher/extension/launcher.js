const status = document.getElementById("status");
const link = document.getElementById("open-paseo");
const params = new URLSearchParams(location.hash.slice(1));
const servers = params.getAll("serverId");
const agents = params.getAll("agentId");
const validId = (value) =>
  typeof value === "string" &&
  /^[\w.-]{1,128}$/u.test(value) &&
  value !== "." &&
  value !== "..";

chrome.runtime.onMessage.addListener((message, _sender, respond) => {
  if (message === "paseo:confirm-launcher") {
    respond(location.href);
  }
});

if (status && link) {
  if (
    servers.length === 1 &&
    agents.length === 1 &&
    validId(servers[0]) &&
    validId(agents[0])
  ) {
    link.href = `paseo://h/${encodeURIComponent(servers[0])}/agent/${encodeURIComponent(agents[0])}`;
    link.hidden = false;
    status.textContent = "Paseo에서 세션을 여는 중입니다.";
    chrome.runtime.sendMessage("paseo:open-launcher").then(
      (result) => {
        if (result?.ok !== true) {
          status.textContent =
            "자동 실행이 완료되지 않았습니다. 세션 열기를 눌러 주세요.";
        }
      },
      () => {
        status.textContent =
          "자동 실행이 완료되지 않았습니다. 세션 열기를 눌러 주세요.";
      },
    );
  } else {
    status.textContent =
      "세션 링크가 올바르지 않습니다. 슬랙에서 링크를 다시 열어 주세요.";
  }
}
