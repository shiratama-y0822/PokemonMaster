export const routes = {
  home: "/home",
  pokedex: "/pokedex",
  boxes: "/boxes",
  boxForm: "/boxes/form",
  boxEdit: (boxId: number) => `/boxes/form?boxId=${boxId}`,
  boxDetail: (boxId: number) => `/boxes/${boxId}`,
  parties: "/parties",
  partyBoxSelect: (
    partyId: number,
    position: number,
    mode: "add" | "change",
  ) => `/boxes?partyId=${partyId}&position=${position}&mode=${mode}`,
  login: "/login",
  typeAisyou: "/type-aisyou",
  root: "/",
  register: "/register",
  loginFailed: "/login-failed",
} as const;

export const menuItems = [
  { label: "ポケモン図鑑", href: routes.pokedex },
  { label: "ポケモンボックス", href: routes.boxes },
  { label: "パーティ一覧", href: routes.parties },
] as const;