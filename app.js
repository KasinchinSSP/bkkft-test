const STORAGE_KEY = "whatsapp-lite-chat-state-v1";

const initialData = [
  {
    id: 1,
    name: "Product Team",
    status: "5 participants",
    unread: 2,
    messages: [
      { by: "incoming", text: "Morning! Sprint review starts in 20 mins.", ts: Date.now() - 3600000 },
      { by: "outgoing", text: "On my way — slides are ready ✅", ts: Date.now() - 3400000 },
      { by: "incoming", text: "Great, see you all in the room.", ts: Date.now() - 3300000 }
    ]
  },
  {
    id: 2,
    name: "Alex",
    status: "online",
    unread: 0,
    messages: [
      { by: "incoming", text: "Can you share the Figma link?", ts: Date.now() - 1800000 },
      { by: "outgoing", text: "Sure, sending in a sec.", ts: Date.now() - 1600000 }
    ]
  },
  {
    id: 3,
    name: "Family",
    status: "last seen today at 11:30",
    unread: 1,
    messages: [
      { by: "incoming", text: "Dinner this weekend?", ts: Date.now() - 1100000 },
      { by: "outgoing", text: "Yes! Saturday works for me.", ts: Date.now() - 900000 }
    ]
  }
];

const appShell = document.querySelector(".app-shell");
const chatList = document.getElementById("chat-list");
const messagesEl = document.getElementById("messages");
const activeChatNameEl = document.getElementById("active-chat-name");
const activeChatStatusEl = document.getElementById("active-chat-status");
const form = document.getElementById("message-form");
const input = document.getElementById("message-input");
const searchInput = document.getElementById("chat-search");
const backToListBtn = document.getElementById("back-to-list");

let chats = loadState();
let activeId = chats[0]?.id ?? 1;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(initialData);
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length ? parsed : structuredClone(initialData);
  } catch {
    return structuredClone(initialData);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(chats));
}

function formatTime(ts) {
  return new Intl.DateTimeFormat("en", { hour: "2-digit", minute: "2-digit" }).format(ts);
}

function getActiveChat() {
  return chats.find((chat) => chat.id === activeId) || chats[0];
}

function createChatItem(chat) {
  const li = document.createElement("li");
  li.className = `chat-item ${chat.id === activeId ? "active" : ""}`;
  li.setAttribute("role", "button");
  li.setAttribute("tabindex", "0");

  const lastMessage = chat.messages.at(-1);
  const name = document.createElement("h3");
  name.className = "chat-item-name";
  name.textContent = chat.name;

  const time = document.createElement("span");
  time.className = "chat-item-time";
  time.textContent = formatTime(lastMessage.ts);

  const preview = document.createElement("p");
  preview.className = "chat-item-preview";
  preview.textContent = lastMessage.text;

  li.append(name, time, preview);

  if (chat.unread > 0) {
    const badge = document.createElement("span");
    badge.className = "chat-item-badge";
    badge.textContent = String(chat.unread);
    li.append(badge);
  }

  const openChat = () => {
    activeId = chat.id;
    chat.unread = 0;
    saveState();
    render();
    appShell.classList.remove("show-list");
  };

  li.addEventListener("click", openChat);
  li.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openChat();
    }
  });

  return li;
}

function renderChatList(filter = "") {
  const query = filter.trim().toLowerCase();
  chatList.innerHTML = "";

  const filtered = chats.filter((chat) => chat.name.toLowerCase().includes(query));

  if (!filtered.length) {
    const empty = document.createElement("li");
    empty.className = "empty-state";
    empty.textContent = "No chats found.";
    chatList.append(empty);
    return;
  }

  filtered.forEach((chat) => chatList.append(createChatItem(chat)));
}

function renderMessages() {
  const chat = getActiveChat();
  activeChatNameEl.textContent = chat.name;
  activeChatStatusEl.textContent = chat.status;
  messagesEl.innerHTML = "";

  chat.messages.forEach((message) => {
    const bubble = document.createElement("article");
    bubble.className = `bubble ${message.by}`;
    bubble.textContent = message.text;

    const meta = document.createElement("small");
    meta.className = "bubble-meta";
    meta.textContent = formatTime(message.ts);
    bubble.append(meta);

    messagesEl.append(bubble);
  });

  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function render() {
  renderChatList(searchInput.value);
  renderMessages();
}

function pushMessage(chat, by, text) {
  chat.messages.push({ by, text, ts: Date.now() });
  saveState();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const value = input.value.trim();
  if (!value) return;

  const chat = getActiveChat();
  pushMessage(chat, "outgoing", value);
  input.value = "";
  render();

  setTimeout(() => {
    pushMessage(chat, "incoming", "Auto reply: got it 👍");
    if (chat.id !== activeId) {
      chat.unread += 1;
      saveState();
    }
    render();
  }, 700);
});

searchInput.addEventListener("input", () => renderChatList(searchInput.value));

backToListBtn.addEventListener("click", () => {
  appShell.classList.add("show-list");
});

if (window.matchMedia("(max-width: 850px)").matches) {
  appShell.classList.add("show-list");
}

render();
