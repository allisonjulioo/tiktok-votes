const STREAKABLE_GIFT = 1;

export function toGiftEvent(data) {
  if (data.gift?.type === STREAKABLE_GIFT && !data.repeatEnd) return null;
  return {
    type: 'gift',
    user: data.user?.displayId,
    nickname: data.user?.nickname,
    giftId: Number(data.giftId),
    name: data.gift?.name,
    coins: data.gift?.diamondCount ?? 0,
    count: data.repeatCount || 1,
  };
}
