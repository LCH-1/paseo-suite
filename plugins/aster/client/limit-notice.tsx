import type {
  PluginClientContext,
  PluginTimelineItemProps,
} from "@getpaseo/plugin/client";
import { Text } from "react-native";
import type { z } from "zod";
import { limitNoticeKind, limitNoticeSchema } from "../shared/limit-notice";

const date = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  month: "long",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

function LimitNotice({
  item,
  theme,
}: PluginTimelineItemProps<z.output<typeof limitNoticeSchema>>) {
  return (
    <Text style={{ color: theme.colors.foregroundMuted, paddingVertical: 6 }}>
      Aster · Claude 계정 중 가장 빠른 초기화: {date.format(item.data.resetsAt)}
      {" (한국시간) · 이 모델 기준"}
    </Text>
  );
}

export function contributeLimitNotice(client: PluginClientContext) {
  return client.addTimelineRenderer({
    kind: limitNoticeKind,
    version: 1,
    schema: limitNoticeSchema,
    Component: LimitNotice,
  });
}
