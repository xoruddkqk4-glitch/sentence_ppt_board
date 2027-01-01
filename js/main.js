const ROLE_OPTIONS = [
  { value: "subject", label: "주어", lane: "major" },
  { value: "verb", label: "동사", lane: "major" },
  { value: "complement", label: "보어", lane: "major" },
  { value: "object", label: "목적어", lane: "major" },
  { value: "adjective", label: "형용사어", lane: "minor" },
  { value: "adverb", label: "부사어", lane: "minor" },
  { value: "title", label: "제목", lane: "major" },
  { value: "subtitle", label: "소제목", lane: "major" }
];

const ROLE_BY_VALUE = Object.fromEntries(ROLE_OPTIONS.map((role) => [role.value, role]));
const ROLE_COLOR_CLASS = {
  subject: "role-subject",
  verb: "role-verb",
  object: "role-object",
  complement: "role-complement",
  adjective: "role-adjective",
  adverb: "role-adverb",
  title: "role-title",
  subtitle: "role-subtitle"
};
const COMPONENT_PALETTE = {
  subject: "#00B8A9",
  verb: "#F6416C",
  object: "#FFDE7D",
  complement: "#9BB8FF",
  adjective: "#008000",
  adverb: "#F8F3D4",
  title: "#0066cc",
  subtitle: "#5d6675"
};
const MAJOR_ROLES = new Set(["subject", "verb", "complement", "object", "title", "subtitle"]);
const BE_VERBS = new Set(["am", "are", "is", "was", "were", "be", "been", "being"]);
const COMMON_VERBS = new Set([
  "read", "reads", "reading", "wrote", "write", "writes", "study", "studies",
  "studied", "learn", "learns", "learned", "saw", "see", "sees", "make",
  "makes", "made", "take", "takes", "took", "give", "gives", "gave", "go",
  "goes", "went", "come", "comes", "came", "think", "thinks", "thought",
  "feel", "feels", "felt", "look", "looks", "looked", "become", "became",
  "seem", "seems", "seemed", "have", "has", "had", "do", "does", "did",
  "can", "could", "will", "would", "should", "may", "might", "must"
]);
const PREPOSITIONS = new Set([
  "in", "on", "at", "by", "for", "from", "to", "with", "without", "about", "of",
  "before", "after", "during", "through", "under", "over", "into", "near",
  "around", "because", "while"
]);
const APOSTROPHE_LIKE_PATTERN = /[\u0060\u00b4\u2018\u2019\u201b\u2032\u02bb\u02bc\uff07]/g;
const CONTRACTION_SUFFIXES = new Set(["s", "t", "re", "ve", "ll", "d", "m"]);
const MINOR_ANCHOR_SPREAD = 11.0;
const SAMPLE_TEXT = "The young students read the story carefully. Their teacher explained the difficult words on the board. They were extremely excited about the new lesson yesterday.";
const EXPORT_MARKER = "WHITEBOARD_PPT_ANALYSIS_TXT_V1";
const EXPORT_JSON_START = "-----BEGIN WHITEBOARD_PPT_ANALYSIS_JSON-----";
const EXPORT_JSON_END = "-----END WHITEBOARD_PPT_ANALYSIS_JSON-----";


const QUICK_TXT_FILES = Object.keys(QUICK_TXT_DATA);
const PICKER_HANDLE_DATABASE = "english_visualization_board_picker";
const PICKER_HANDLE_STORE = "handles";
const RECENT_PICKER_HANDLE_KEY = "recent-file";

const state = {
  passages: [],
  currentPassageIndex: 0,
  passageTitle: "",
  passageText: "",
  sentences: [],
  currentSentenceIndex: 0,
  componentSerial: 1,
  mode: "input",
  settings: {
    theme: "light",
    align: "center"
  },
  draggedComponentId: null,
  minorRevealCount: 0,
  minorSlots: [],
  lastModifierClickIndex: null,
  lastModifierComponentId: null,
  currentFileName: null,
  currentFileHandle: null,
  currentServerFilePath: null,
  localServerApiReady: false,
  localServerVersion: 0,
  localServerCapabilities: [],
  fileIoInFlight: null,
  directFileNoticeDismissed: false,
  recentPickerHandle: null,
  preferInputFileImport: false,
  hasLoadedAnalysis: false,
  focusedComponentId: null,
  analysisLevelCount: 3,
  activeConnectiveColor: "yellow",
  connectiveSelectionAnchor: null,
  passageShareMode: "plain",
  draggedOutlineSentenceIndex: null,
  hiddenPassageLevels: [],
  hiddenPassageSentenceIndexes: [],
  selectedOutlineSentenceIndexes: [],
  lastOutlineSentenceClickIndex: null,
  vocabularyItems: [],
  koreanTopic: "",
  showKoreanTopicInShare: false,
  isKoreanTopicRevealed: false,
  saveFeedbackTimer: null,
  outlineFocusSentenceIndex: null,
  passageShareFitCache: new Map()
};

const elements = {
  app: document.getElementById("app"),
  projectPassageBar: document.getElementById("projectPassageBar"),
  prevPassageButton: document.getElementById("prevPassageButton"),
  nextPassageButton: document.getElementById("nextPassageButton"),
  passageProjectSelect: document.getElementById("passageProjectSelect"),
  renamePassageButton: document.getElementById("renamePassageButton"),
  addPassageButton: document.getElementById("addPassageButton"),
  deletePassageButton: document.getElementById("deletePassageButton"),
  deleteAllPassagesButton: document.getElementById("deleteAllPassagesButton"),
  inputPassageBadge: document.getElementById("inputPassageBadge"),
  passageTitleInput: document.getElementById("passageTitleInput"),
  projectFileNameBadge: document.getElementById("projectFileNameBadge"),
  saveStatus: document.getElementById("saveStatus"),
  vocabularyView: document.getElementById("vocabularyView"),
  vocabularyShareView: document.getElementById("vocabularyShareView"),
  vocabularyList: document.getElementById("vocabularyList"),
  vocabularyShareContent: document.getElementById("vocabularyShareContent"),
  vocabularyShareProgress: document.getElementById("vocabularyShareProgress"),
  vocabularyMessage: document.getElementById("vocabularyMessage"),
  addVocabularyButton: document.getElementById("addVocabularyButton"),
  inputView: document.getElementById("inputView"),
  editView: document.getElementById("editView"),
  presentView: document.getElementById("presentView"),
  analysisView: document.getElementById("analysisView"),
  passageShareView: document.getElementById("passageShareView"),
  passageForm: document.getElementById("passageForm"),
  passageInput: document.getElementById("passageInput"),
  inputMessage: document.getElementById("inputMessage"),
  editMessage: document.getElementById("editMessage"),
  sampleButton: document.getElementById("sampleButton"),
  clearButton: document.getElementById("clearButton"),
  inputImportButton: document.getElementById("inputImportButton"),
  fileNameDisplay: document.getElementById("fileNameDisplay"),
  analysisFileInput: document.getElementById("analysisFileInput"),
  headerInputButton: document.getElementById("headerInputButton"),
  headerVocabularyButton: document.getElementById("headerVocabularyButton"),
  headerVocabularyShareButton: document.getElementById("headerVocabularyShareButton"),
  headerEditButton: document.getElementById("headerEditButton"),
  headerPresentButton: document.getElementById("headerPresentButton"),
  headerAnalysisButton: document.getElementById("headerAnalysisButton"),
  headerPassageShareButton: document.getElementById("headerPassageShareButton"),
  headerSaveTxtButton: document.getElementById("headerSaveTxtButton"),
  headerSaveAsTxtButton: document.getElementById("headerSaveAsTxtButton"),
  editProgress: document.getElementById("editProgress"),
  presentProgress: document.getElementById("presentProgress"),
  sentenceTextEditor: document.getElementById("sentenceTextEditor"),
  applySentenceTextButton: document.getElementById("applySentenceTextButton"),
  addSentenceButton: document.getElementById("addSentenceButton"),
  deleteSentenceButton: document.getElementById("deleteSentenceButton"),
  toggleImportantButton: document.getElementById("toggleImportantButton"),
  majorEditLane: document.getElementById("majorEditLane"),
  minorEditLane: document.getElementById("minorEditLane"),
  majorPresentLane: document.getElementById("majorPresentLane"),
  minorAnchorLane: document.getElementById("minorAnchorLane"),
  minorPresentLane: document.getElementById("minorPresentLane"),
  emptyMinorNote: document.getElementById("emptyMinorNote"),
  presentClickProgress: document.getElementById("presentClickProgress"),
  importantPresentNav: document.getElementById("importantPresentNav"),
  presentFitButton: document.getElementById("presentFitButton"),
  analysisLevelCount: document.getElementById("analysisLevelCount"),
  sentenceAnalysisList: document.getElementById("sentenceAnalysisList"),
  koreanTopicSection: document.getElementById("koreanTopicSection"),
  koreanTopicInput: document.getElementById("koreanTopicInput"),
  koreanTopicShareToggle: document.getElementById("koreanTopicShareToggle"),
  passageShareTopicBanner: document.getElementById("passageShareTopicBanner"),
  passageShareTopicCard: document.getElementById("passageShareTopicCard"),
  passageShareTopicText: document.getElementById("passageShareTopicText"),
  passageShareTopicHint: document.getElementById("passageShareTopicHint"),
  passageShareTopicMaskButton: document.getElementById("passageShareTopicMaskButton"),
  passageShareTopicModal: document.getElementById("passageShareTopicModal"),
  passageShareTopicModalText: document.getElementById("passageShareTopicModalText"),
  passageShareTopicModalClose: document.getElementById("passageShareTopicModalClose"),
  plainShareModeButton: document.getElementById("plainShareModeButton"),
  visualShareModeButton: document.getElementById("visualShareModeButton"),
  outlineShareModeButton: document.getElementById("outlineShareModeButton"),
  passageShareFullscreenButton: document.getElementById("passageShareFullscreenButton"),
  passageShareHelper: document.getElementById("passageShareHelper"),
  passageShareLevelFilters: document.getElementById("passageShareLevelFilters"),
  passageShareSentenceBar: document.getElementById("passageShareSentenceBar"),
  outlineSelectAllBtn: document.getElementById("outlineSelectAllBtn"),
  outlineDeselectAllBtn: document.getElementById("outlineDeselectAllBtn"),
  outlineHideSelectedBtn: document.getElementById("outlineHideSelectedBtn"),
  outlineShowSelectedBtn: document.getElementById("outlineShowSelectedBtn"),
  outlineShowAllBtn: document.getElementById("outlineShowAllBtn"),
  outlineSentenceStatusBadge: document.getElementById("outlineSentenceStatusBadge"),
  passageShareContent: document.getElementById("passageShareContent"),
  presentFirstSentenceButton: document.getElementById("presentFirstSentenceButton"),
  presentLastSentenceButton: document.getElementById("presentLastSentenceButton"),
  screenOffOverlay: document.getElementById("screenOffOverlay"),
  screenOnButton: document.getElementById("screenOnButton"),
  editFirstButton: document.getElementById("editFirstButton"),
  editPrevButton: document.getElementById("editPrevButton"),
  editNextButton: document.getElementById("editNextButton"),
  editLastButton: document.getElementById("editLastButton"),
  presentPrevButton: document.getElementById("presentPrevButton"),
  presentNextButton: document.getElementById("presentNextButton"),
  elementDetailOverlay: document.getElementById("elementDetailOverlay"),
  elementDetailRole: document.getElementById("elementDetailRole"),
  elementDetailText: document.getElementById("elementDetailText"),
  elementCloseButton: document.getElementById("elementCloseButton"),
  headerUndoButton: document.getElementById("headerUndoButton"),
  headerRedoButton: document.getElementById("headerRedoButton"),
  directFileNoticeBanner: document.getElementById("directFileNoticeBanner"),
  directFileNoticeText: document.getElementById("directFileNoticeText"),
  retryLocalServerButton: document.getElementById("retryLocalServerButton"),
  dismissDirectFileNoticeButton: document.getElementById("dismissDirectFileNoticeButton"),
  fileDropOverlay: document.getElementById("fileDropOverlay")
};

const undoStack = [];
const redoStack = [];
const MAX_HISTORY_SNAPSHOTS = 50;

function createEmptyPassageEntry() {
  return {
    passageTitle: "",
    passageText: "",
    koreanTopic: "",
    showKoreanTopicInShare: false,
    sentences: [],
    currentSentenceIndex: 0,
    componentSerial: 1,
    analysisLevelCount: 3,
    passageShareMode: "plain",
    hiddenPassageLevels: [],
    hiddenPassageSentenceIndexes: [],
    vocabularyItems: []
  };
}

function extractActivePassageEntry() {
  const inputElVal = elements.passageInput ? elements.passageInput.value : "";
  const rawPassageText = state.mode === "input" && elements.passageInput
    ? inputElVal
    : (state.passageText || state.sentences.map((s) => s.text).join(" ") || inputElVal);
  const titleElVal = elements.passageTitleInput ? elements.passageTitleInput.value.trim() : "";
  const rawPassageTitle = state.mode === "input" && elements.passageTitleInput
    ? titleElVal
    : (state.passageTitle || titleElVal);
  const topicElVal = elements.koreanTopicInput ? elements.koreanTopicInput.value : "";
  const rawKoreanTopic = state.koreanTopic || topicElVal || "";
  return JSON.parse(JSON.stringify({
    passageTitle: rawPassageTitle,
    passageText: rawPassageText,
    koreanTopic: rawKoreanTopic,
    showKoreanTopicInShare: Boolean(state.showKoreanTopicInShare),
    sentences: state.sentences || [],
    currentSentenceIndex: state.currentSentenceIndex || 0,
    componentSerial: state.componentSerial || 1,
    analysisLevelCount: state.analysisLevelCount || 3,
    passageShareMode: state.passageShareMode || "plain",
    hiddenPassageLevels: state.hiddenPassageLevels || [],
    hiddenPassageSentenceIndexes: state.hiddenPassageSentenceIndexes || [],
    vocabularyItems: state.vocabularyItems || []
  }));
}

function ensureProjectPassagesInitialized() {
  if (!Array.isArray(state.passages) || state.passages.length === 0) {
    state.passages = [extractActivePassageEntry()];
    state.currentPassageIndex = 0;
  }
  state.currentPassageIndex = Math.max(0, Math.min(Number(state.currentPassageIndex) || 0, state.passages.length - 1));
}

function syncActivePassageToProject() {
  ensureProjectPassagesInitialized();
  state.passages[state.currentPassageIndex] = extractActivePassageEntry();
}

function applyPassageEntryToActiveState(entry, options = {}) {
  const { preserveViewMenu = false } = options;
  const data = entry ? JSON.parse(JSON.stringify(entry)) : createEmptyPassageEntry();
  state.passageTitle = String(data.passageTitle || "").trim();
  state.passageText = data.passageText || "";
  state.koreanTopic = data.koreanTopic || "";
  state.showKoreanTopicInShare = Boolean(data.showKoreanTopicInShare);
  state.isKoreanTopicRevealed = false;
  hidePassageShareTopicModal();
  state.sentences = Array.isArray(data.sentences) ? data.sentences : [];
  state.currentSentenceIndex = Math.max(0, Math.min(data.currentSentenceIndex || 0, Math.max(0, state.sentences.length - 1)));
  state.componentSerial = data.componentSerial || 1;
  state.analysisLevelCount = clamp(2, Number(data.analysisLevelCount) || 3, 9);
  state.hiddenPassageLevels = Array.isArray(data.hiddenPassageLevels) ? data.hiddenPassageLevels : [];
  state.hiddenPassageSentenceIndexes = Array.isArray(data.hiddenPassageSentenceIndexes) ? data.hiddenPassageSentenceIndexes : [];
  if (!preserveViewMenu) {
    state.passageShareMode = ["plain", "visual", "outline"].includes(data.passageShareMode) ? data.passageShareMode : "plain";
  }
  if (vocabularyFeature && typeof vocabularyFeature.normalize === "function") {
    state.vocabularyItems = vocabularyFeature.normalize(data.vocabularyItems);
  } else {
    state.vocabularyItems = Array.isArray(data.vocabularyItems) ? data.vocabularyItems : [];
  }
  state.minorRevealCount = 0;
  state.minorSlots = [];
  state.lastModifierClickIndex = null;
  state.lastModifierComponentId = null;
  state.focusedComponentId = null;
  state.connectiveSelectionAnchor = null;
  state.draggedOutlineSentenceIndex = null;
  state.selectedOutlineSentenceIndexes = [];
  state.lastOutlineSentenceClickIndex = null;
  state.vocabularyShareFocusRow = null;
  state.vocabularyShareSelectedItemId = null;
  state.vocabularyShareStep = 0;
  state.draggedVocabularyIndex = null;
  state.outlineFocusSentenceIndex = null;
  if (state.passageShareFitCache && typeof state.passageShareFitCache.clear === "function") {
    state.passageShareFitCache.clear();
  }
  if (elements.passageTitleInput) {
    elements.passageTitleInput.value = state.passageTitle;
  }
  if (elements.passageInput) {
    elements.passageInput.value = state.passageText;
  }
  if (elements.koreanTopicInput) {
    elements.koreanTopicInput.value = state.koreanTopic;
  }
}

function getPassageOptionLabel(entry, index, total) {
  const customTitle = String(entry?.passageTitle || "").replace(/\s+/g, " ").trim();
  const rawText = String(entry?.passageText || entry?.sentences?.[0]?.text || "")
    .replace(/^\/\/|\/\/$/g, "")
    .replace(/^\/|\/$/g, "")
    .replace(/\s+/g, " ")
    .trim();
  const prefix = `지문 ${index + 1} / ${total}`;
  if (customTitle) {
    const shortCustom = customTitle.length > 32 ? `${customTitle.slice(0, 32)}…` : customTitle;
    return `${prefix} — ${shortCustom}`;
  }
  if (rawText) {
    const shortText = rawText.length > 28 ? `${rawText.slice(0, 28)}…` : rawText;
    return `${prefix} — ${shortText}`;
  }
  return `${prefix} (빈 지문)`;
}

function renameCurrentProjectPassage() {
  ensureProjectPassagesInitialized();
  const currentNum = state.currentPassageIndex + 1;
  const total = state.passages.length;
  const currentTitle = state.mode === "input" && elements.passageTitleInput
    ? elements.passageTitleInput.value.trim()
    : (state.passageTitle || "");
  const nextTitle = prompt(
    `지문 ${currentNum} / ${total}의 이름을 입력하세요.\n(비워두면 지문 첫 문장이 자동으로 표시됩니다)`,
    currentTitle
  );
  if (nextTitle === null) {
    return;
  }

  const trimmedTitle = nextTitle.replace(/\s+/g, " ").trim();
  if (trimmedTitle === currentTitle) {
    return;
  }

  pushHistoryState();
  state.passageTitle = trimmedTitle;
  if (elements.passageTitleInput) {
    elements.passageTitleInput.value = trimmedTitle;
  }
  syncActivePassageToProject();
  updateProjectPassageBar();
  showSaveFeedback(
    trimmedTitle
      ? `✏️ 지문 ${currentNum}번의 이름을 '${trimmedTitle}'(으)로 변경했습니다.`
      : `✏️ 지문 ${currentNum}번의 사용자 지정 이름을 해제했습니다.`
  );
}

function updateProjectPassageBar() {
  ensureProjectPassagesInitialized();
  const total = state.passages.length;
  const current = state.currentPassageIndex;

  if (elements.prevPassageButton) {
    elements.prevPassageButton.disabled = current <= 0;
  }
  if (elements.nextPassageButton) {
    elements.nextPassageButton.disabled = current >= total - 1;
  }
  if (elements.deletePassageButton) {
    elements.deletePassageButton.disabled = total <= 1;
  }
  if (elements.inputPassageBadge) {
    elements.inputPassageBadge.textContent = `지문 ${current + 1} / ${total}`;
  }
  if (elements.passageProjectSelect) {
    const activeEntry = extractActivePassageEntry();
    elements.passageProjectSelect.innerHTML = "";
    state.passages.forEach((entry, idx) => {
      const option = document.createElement("option");
      option.value = String(idx);
      option.textContent = getPassageOptionLabel(idx === current ? activeEntry : entry, idx, total);
      option.selected = idx === current;
      elements.passageProjectSelect.appendChild(option);
    });
  }
  updateFileNameDisplay();
}

function goToProjectPassage(targetIndex) {
  ensureProjectPassagesInitialized();
  if (targetIndex < 0 || targetIndex >= state.passages.length || targetIndex === state.currentPassageIndex) {
    updateProjectPassageBar();
    return;
  }

  pushHistoryState();
  applyPendingEdits();
  syncActivePassageToProject();

  state.currentPassageIndex = targetIndex;
  state.hasLoadedAnalysis = false;
  applyPassageEntryToActiveState(state.passages[targetIndex], { preserveViewMenu: true });
  state.passages[targetIndex].passageShareMode = state.passageShareMode;

  if (elements.inputMessage) elements.inputMessage.textContent = "";
  if (elements.editMessage) elements.editMessage.textContent = "";
  if (elements.vocabularyMessage) elements.vocabularyMessage.textContent = "";

  const sentenceRequiredModes = new Set(["edit", "present", "analysis", "passage-share"]);
  if (sentenceRequiredModes.has(state.mode) && state.sentences.length === 0) {
    setMode("input");
  } else {
    render();
    if (vocabularyFeature && typeof vocabularyFeature.renderAnalysis === "function") {
      vocabularyFeature.renderAnalysis();
    }
    if (state.mode === "vocabulary-share" && vocabularyFeature && typeof vocabularyFeature.renderShare === "function") {
      vocabularyFeature.renderShare();
    }
  }

  updateProjectPassageBar();
  showSaveFeedback(`📄 프로젝트 지문 ${targetIndex + 1} / ${state.passages.length}(으)로 이동했습니다.`);
}

function addProjectPassage() {
  ensureProjectPassagesInitialized();
  pushHistoryState();
  applyPendingEdits();
  syncActivePassageToProject();

  const newEntry = createEmptyPassageEntry();
  state.passages.push(newEntry);
  state.currentPassageIndex = state.passages.length - 1;
  state.hasLoadedAnalysis = false;
  applyPassageEntryToActiveState(newEntry);

  if (elements.inputMessage) {
    elements.inputMessage.style.color = "var(--color-primary)";
    elements.inputMessage.textContent = `➕ 프로젝트에 새 지문(지문 ${state.currentPassageIndex + 1} / ${state.passages.length})이 추가되었습니다. 지문을 입력하거나 TXT를 불러오세요.`;
  }
  if (elements.editMessage) elements.editMessage.textContent = "";
  if (elements.vocabularyMessage) elements.vocabularyMessage.textContent = "";

  setMode("input");
  if (vocabularyFeature && typeof vocabularyFeature.renderAnalysis === "function") {
    vocabularyFeature.renderAnalysis();
  }
  updateProjectPassageBar();
  elements.passageInput?.focus();
  showSaveFeedback(`➕ 프로젝트에 지문 ${state.currentPassageIndex + 1} / ${state.passages.length}을(를) 추가했습니다.`);
}

function deleteCurrentProjectPassage() {
  ensureProjectPassagesInitialized();
  if (state.passages.length <= 1) {
    alert("프로젝트에는 최소 1개의 지문이 필요합니다. 지문 내용을 비우려면 1단계의 '초기화' 버튼을 눌러 주세요.");
    return;
  }

  const removingNumber = state.currentPassageIndex + 1;
  if (!confirm(`프로젝트에서 현재 지문(지문 ${removingNumber} / ${state.passages.length})을 삭제하시겠습니까?`)) {
    return;
  }

  pushHistoryState();
  state.passages.splice(state.currentPassageIndex, 1);
  state.currentPassageIndex = Math.max(0, Math.min(state.currentPassageIndex, state.passages.length - 1));
  state.hasLoadedAnalysis = false;
  applyPassageEntryToActiveState(state.passages[state.currentPassageIndex]);

  if (elements.inputMessage) elements.inputMessage.textContent = "";
  if (elements.editMessage) elements.editMessage.textContent = "";
  if (elements.vocabularyMessage) elements.vocabularyMessage.textContent = "";

  const sentenceRequiredModes = new Set(["edit", "present", "analysis", "passage-share"]);
  if (sentenceRequiredModes.has(state.mode) && state.sentences.length === 0) {
    setMode("input");
  } else {
    render();
    if (vocabularyFeature && typeof vocabularyFeature.renderAnalysis === "function") {
      vocabularyFeature.renderAnalysis();
    }
    if (state.mode === "vocabulary-share" && vocabularyFeature && typeof vocabularyFeature.renderShare === "function") {
      vocabularyFeature.renderShare();
    }
  }

  updateProjectPassageBar();
  showSaveFeedback(`🗑️ 지문 ${removingNumber}번을 삭제했습니다. (현재 지문 ${state.currentPassageIndex + 1} / ${state.passages.length})`);
}

function deleteAllProjectPassages() {
  ensureProjectPassagesInitialized();
  if (!confirm("프로젝트의 모든 지문을 삭제하고 새로운 빈 프로젝트 상태로 돌아가시겠습니까?")) {
    return;
  }

  pushHistoryState();
  const emptyEntry = createEmptyPassageEntry();
  state.passages = [emptyEntry];
  state.currentPassageIndex = 0;
  state.hasLoadedAnalysis = false;
  state.activeConnectiveColor = "yellow";
  state.currentFileName = null;
  state.currentFileHandle = null;
  state.currentServerFilePath = null;
  updateFileNameDisplay();
  applyPassageEntryToActiveState(emptyEntry);

  if (elements.inputMessage) {
    elements.inputMessage.style.color = "var(--color-primary)";
    elements.inputMessage.textContent = "모든 지문이 삭제되어 새로운 빈 프로젝트 상태로 초기화되었습니다.";
  }
  if (elements.editMessage) elements.editMessage.textContent = "";
  if (elements.vocabularyMessage) elements.vocabularyMessage.textContent = "";

  setMode("input");
  if (vocabularyFeature && typeof vocabularyFeature.renderAnalysis === "function") {
    vocabularyFeature.renderAnalysis();
  }
  updateProjectPassageBar();
  elements.passageInput?.focus();
  showSaveFeedback("🗑️ 모든 지문을 삭제하고 새 빈 프로젝트 상태로 초기화했습니다.");
}

function getAppStateSnapshot() {
  syncActivePassageToProject();
  return JSON.stringify({
    passages: state.passages,
    currentPassageIndex: state.currentPassageIndex,
    passageTitle: state.passageTitle,
    passageText: state.passageText,
    koreanTopic: state.koreanTopic,
    showKoreanTopicInShare: state.showKoreanTopicInShare,
    sentences: state.sentences,
    currentSentenceIndex: state.currentSentenceIndex,
    componentSerial: state.componentSerial,
    analysisLevelCount: state.analysisLevelCount,
    hiddenPassageLevels: state.hiddenPassageLevels,
    hiddenPassageSentenceIndexes: state.hiddenPassageSentenceIndexes,
    passageShareMode: state.passageShareMode,
    vocabularyItems: state.vocabularyItems
  });
}

function pushHistoryState() {
  const snapshot = getAppStateSnapshot();
  if (undoStack.length > 0 && undoStack[undoStack.length - 1] === snapshot) {
    return;
  }
  undoStack.push(snapshot);
  if (undoStack.length > MAX_HISTORY_SNAPSHOTS) {
    undoStack.shift();
  }
  redoStack.length = 0;
  updateUndoRedoButtons();
}

function restoreAppStateSnapshot(snapshotStr) {
  try {
    const data = JSON.parse(snapshotStr);
    if (Array.isArray(data.passages) && data.passages.length > 0) {
      state.passages = data.passages;
      state.currentPassageIndex = Math.max(0, Math.min(Number(data.currentPassageIndex) || 0, state.passages.length - 1));
      applyPassageEntryToActiveState(state.passages[state.currentPassageIndex]);
    } else {
      applyPassageEntryToActiveState(data);
      state.passages = [extractActivePassageEntry()];
      state.currentPassageIndex = 0;
    }
    render();
    if (vocabularyFeature && typeof vocabularyFeature.renderAnalysis === "function") {
      vocabularyFeature.renderAnalysis();
    }
    if (state.mode === "vocabulary-share" && vocabularyFeature && typeof vocabularyFeature.renderShare === "function") {
      vocabularyFeature.renderShare();
    }
    updateProjectPassageBar();
  } catch (err) {
    console.warn("Snapshot restore failed:", err);
  }
}

function undoState() {
  if (undoStack.length === 0) return false;
  const currentSnapshot = getAppStateSnapshot();
  redoStack.push(currentSnapshot);
  const previousSnapshot = undoStack.pop();
  restoreAppStateSnapshot(previousSnapshot);
  updateUndoRedoButtons();
  showSaveFeedback("↩️ 이전 작업 상태로 되돌렸습니다. (Undo)");
  return true;
}

function redoState() {
  if (redoStack.length === 0) return false;
  const currentSnapshot = getAppStateSnapshot();
  undoStack.push(currentSnapshot);
  const nextSnapshot = redoStack.pop();
  restoreAppStateSnapshot(nextSnapshot);
  updateUndoRedoButtons();
  showSaveFeedback("↪️ 다시 실행했습니다. (Redo)");
  return true;
}

function updateUndoRedoButtons() {
  if (elements.headerUndoButton) {
    elements.headerUndoButton.disabled = undoStack.length === 0;
  }
  if (elements.headerRedoButton) {
    elements.headerRedoButton.disabled = redoStack.length === 0;
  }
}

const vocabularyFeature = window.VocabularyFeature.init({ state, elements, pushHistoryState });
const presentToolsFeature = window.PresentToolsFeature?.init({
  state,
  elements,
  togglePresentFullscreen,
  togglePassageShareFullscreen
});

function splitSentences(text) {
  const normalized = normalizeApostrophes(text).trim();
  if (!normalized) {
    return [];
  }

  const tokens = [];
  const regex = /(\/\/[\s\S]*?\/\/)|(\/[^\/]+?\/)/g;
  let match;
  let lastIndex = 0;

  while ((match = regex.exec(normalized)) !== null) {
    const beforeText = normalized.slice(lastIndex, match.index).trim();
    if (beforeText) {
      tokens.push(...splitPlainSentences(beforeText));
    }
    tokens.push(match[0].trim());
    lastIndex = regex.lastIndex;
  }

  const afterText = normalized.slice(lastIndex).trim();
  if (afterText) {
    tokens.push(...splitPlainSentences(afterText));
  }

  return tokens.filter(Boolean);
}

function splitPlainSentences(text) {
  const cleaned = text.replace(/\s+/g, " ");
  const matches = cleaned.match(/[^.!?]+[.!?]+["')\]]?|[^.!?]+$/g) || [];
  return matches.map((s) => s.trim()).filter(Boolean);
}

function analyzeSentence(sentenceText, sentenceIndex) {
  const isTitle = sentenceText.startsWith("//") && sentenceText.endsWith("//");
  const isSubtitle = !isTitle && sentenceText.startsWith("/") && sentenceText.endsWith("/");

  if (isTitle || isSubtitle) {
    const cleanText = isTitle
      ? sentenceText.slice(2, -2).trim()
      : sentenceText.slice(1, -1).trim();

    return [{
      id: `s${sentenceIndex + 1}-c1-0`,
      text: cleanText,
      role: isTitle ? "title" : "subtitle",
      lane: "major",
      startIndex: 0,
      endIndex: 1,
      order: 1
    }];
  }

  const displayWords = getDisplayWords(sentenceText);
  const plainWords = displayWords.map(getWordCore).filter(Boolean);

  if (plainWords.length === 0) {
    return [];
  }

  const verbIndex = findVerbIndex(plainWords);
  const subjectStart = 0;
  const subjectEnd = Math.max(verbIndex, 1);
  const verbStart = verbIndex;
  const verbEnd = Math.min(verbIndex + getVerbSpan(plainWords, verbIndex), plainWords.length);
  const verbWords = plainWords.slice(verbStart, verbEnd);
  const afterVerbStart = verbEnd;
  const afterVerb = plainWords.slice(afterVerbStart);
  const splitAfterVerb = splitMinorPhrase(afterVerb);
  const components = [];

  addComponent(components, sentenceIndex, "subject", displayWords.slice(subjectStart, subjectEnd), subjectStart, subjectEnd);
  addComponent(components, sentenceIndex, "verb", displayWords.slice(verbStart, verbEnd), verbStart, verbEnd);

  if (splitAfterVerb.core.length > 0) {
    const role = BE_VERBS.has(verbWords[verbWords.length - 1]?.toLowerCase()) ? "complement" : "object";
    const coreStart = afterVerbStart + splitAfterVerb.coreStartOffset;
    addComponent(components, sentenceIndex, role, displayWords.slice(coreStart, coreStart + splitAfterVerb.core.length), coreStart, coreStart + splitAfterVerb.core.length);
  }

  splitAfterVerb.minors.forEach((minor, index) => {
    const role = minor.words.some((word) => word.toLowerCase().endsWith("ly")) ? "adverb" : "adverb";
    const minorStart = afterVerbStart + minor.startOffset;
    addComponent(components, sentenceIndex, role, displayWords.slice(minorStart, minorStart + minor.words.length), minorStart, minorStart + minor.words.length, index);
  });

  if (components.length === 0) {
    addComponent(components, sentenceIndex, "subject", displayWords, 0, displayWords.length);
  }

  return components.map((component, order) => ({ ...component, order: order + 1 }));
}

function findVerbIndex(words) {
  const lowerWords = words.map((word) => word.toLowerCase());
  const explicitIndex = lowerWords.findIndex((word) => BE_VERBS.has(word) || COMMON_VERBS.has(word));
  if (explicitIndex > 0) {
    return explicitIndex;
  }

  const suffixIndex = lowerWords.findIndex((word, index) => index > 0 && /(ed|ing|s)$/.test(word));
  if (suffixIndex > 0) {
    return suffixIndex;
  }

  return Math.min(1, Math.max(0, words.length - 1));
}

function getVerbSpan(words, verbIndex) {
  const nextWord = words[verbIndex + 1]?.toLowerCase();
  if (nextWord && (COMMON_VERBS.has(nextWord) || nextWord.endsWith("ed") || nextWord.endsWith("ing"))) {
    return 2;
  }
  return 1;
}

function splitMinorPhrase(words) {
  const core = [];
  const minors = [];
  let coreStartOffset = null;
  let coreClosed = false;

  for (let index = 0; index < words.length; index += 1) {
    const lowerWord = words[index].toLowerCase();
    if (lowerWord.endsWith("ly")) {
      minors.push({ words: [words[index]], startOffset: index });
      if (core.length > 0) {
        coreClosed = true;
      }
      continue;
    }

    if (PREPOSITIONS.has(lowerWord)) {
      const startOffset = index;
      const phrase = [words[index]];
      if (core.length > 0) {
        coreClosed = true;
      }
      index += 1;
      while (index < words.length) {
        const nextLowerWord = words[index].toLowerCase();
        if (PREPOSITIONS.has(nextLowerWord) || nextLowerWord.endsWith("ly")) {
          index -= 1;
          break;
        }
        phrase.push(words[index]);
        index += 1;
      }
      minors.push({ words: phrase, startOffset });
      continue;
    }

    if (coreClosed) {
      const startOffset = index;
      const phrase = [words[index]];
      index += 1;
      while (index < words.length) {
        const nextLowerWord = words[index].toLowerCase();
        if (PREPOSITIONS.has(nextLowerWord) || nextLowerWord.endsWith("ly")) {
          index -= 1;
          break;
        }
        phrase.push(words[index]);
        index += 1;
      }
      minors.push({ words: phrase, startOffset });
      continue;
    }

    if (coreStartOffset === null) {
      coreStartOffset = index;
    }
    core.push(words[index]);
  }

  return {
    core,
    coreStartOffset: coreStartOffset ?? 0,
    minors
  };
}

function addComponent(collection, sentenceIndex, role, words, startIndex, endIndex, variant = 0) {
  const text = words.join(" ").trim();
  if (!text) {
    return;
  }

  collection.push({
    id: `s${sentenceIndex + 1}-c${collection.length + 1}-${variant}`,
    text,
    role,
    lane: ROLE_BY_VALUE[role].lane,
    startIndex,
    endIndex,
    order: collection.length + 1
  });
}

function isPassageInputUnchanged(inputVal) {
  if (state.sentences.length === 0) {
    return false;
  }
  const trimmedInput = String(inputVal ?? (elements.passageInput ? elements.passageInput.value : "")).trim();
  if (!trimmedInput) {
    return false;
  }
  if (trimmedInput === String(state.passageText || "").trim()) {
    return true;
  }
  const inputSentences = splitSentences(trimmedInput).map((s) => s.trim());
  if (inputSentences.length !== state.sentences.length) {
    return false;
  }
  return inputSentences.every((text, idx) => text === String(state.sentences[idx]?.text || "").trim());
}

function preparePresentation() {
  const text = elements.passageInput.value;
  const sentences = splitSentences(text);
  const previousSentences = Array.isArray(state.sentences) ? state.sentences : [];
  const usedPrevIndexes = new Set();

  state.passageText = text;
  state.sentences = sentences.map((sentenceText, index) => {
    const trimmedText = sentenceText.trim();
    let matchedPrev = null;
    if (previousSentences[index] && String(previousSentences[index].text || "").trim() === trimmedText && !usedPrevIndexes.has(index)) {
      matchedPrev = previousSentences[index];
      usedPrevIndexes.add(index);
    } else {
      const foundIdx = previousSentences.findIndex(
        (prev, idx) => !usedPrevIndexes.has(idx) && String(prev?.text || "").trim() === trimmedText
      );
      if (foundIdx !== -1) {
        matchedPrev = previousSentences[foundIdx];
        usedPrevIndexes.add(foundIdx);
      }
    }

    if (matchedPrev && Array.isArray(matchedPrev.components) && matchedPrev.components.length > 0) {
      const cloned = JSON.parse(JSON.stringify(matchedPrev));
      cloned.id = `sentence-${index + 1}`;
      cloned.text = sentenceText;
      cloned.wordCount = getPlainWords(sentenceText).length;
      cloned.components.forEach((comp, cIdx) => {
        comp.id = `s${index + 1}-c${cIdx + 1}`;
      });
      return cloned;
    }

    return {
      id: `sentence-${index + 1}`,
      text: sentenceText,
      isImportant: false,
      abstractLevel: 1,
      connectiveIndexes: [],
      connectiveColors: {},
      wordCount: getPlainWords(sentenceText).length,
      components: analyzeSentence(sentenceText, index)
    };
  });
  state.currentSentenceIndex = Math.max(0, Math.min(state.currentSentenceIndex || 0, Math.max(0, state.sentences.length - 1)));
  state.minorRevealCount = 0;
  state.componentSerial = countImportedComponents(state.sentences) + 1;
  syncActivePassageToProject();
  updateProjectPassageBar();

  return state.sentences.length;
}

function setMode(mode) {
  const previousMode = state.mode;
  state.mode = mode;
  if (mode === "present" && previousMode !== "present") {
    state.minorRevealCount = 0;
  }
  if (mode === "passage-share" && previousMode !== "passage-share") {
    state.isKoreanTopicRevealed = false;
  }
  if (mode !== "present") {
    hideElementDetail();
  }
  if (mode !== "passage-share") {
    hidePassageShareTopicModal();
  }
  elements.app.dataset.mode = mode;
  document.documentElement.classList.toggle("present-lock", mode === "present");
  elements.vocabularyView.classList.toggle("hidden", mode !== "vocabulary");
  elements.vocabularyShareView.classList.toggle("hidden", mode !== "vocabulary-share");
  elements.inputView.classList.toggle("hidden", mode !== "input");
  elements.editView.classList.toggle("hidden", mode !== "edit");
  elements.presentView.classList.toggle("hidden", mode !== "present");
  elements.analysisView.classList.toggle("hidden", mode !== "analysis");
  elements.passageShareView.classList.toggle("hidden", mode !== "passage-share");
  updateHeaderWorkflow(mode);
  render();
  presentToolsFeature?.notifyStateChange?.();
}

function updateHeaderWorkflow(mode) {
  const buttonModes = [
    [elements.headerVocabularyButton, "vocabulary"],
    [elements.headerVocabularyShareButton, "vocabulary-share"],
    [elements.headerInputButton, "input"],
    [elements.headerEditButton, "edit"],
    [elements.headerPresentButton, "present"],
    [elements.headerAnalysisButton, "analysis"],
    [elements.headerPassageShareButton, "passage-share"]
  ];
  buttonModes.forEach(([button, buttonMode]) => {
    button?.classList.toggle("is-current", mode === buttonMode);
    button?.setAttribute("aria-current", mode === buttonMode ? "step" : "false");
  });
}

function goToWorkflowMode(mode) {
  applyPendingEdits();
  if (mode === "vocabulary" || mode === "vocabulary-share") {
    setMode(mode);
    return;
  }
  if (mode === "input") {
    goToInputStart();
    return;
  }
  if (state.sentences.length === 0) {
    alert("먼저 1단계에서 영어 지문을 입력하고 문장 분석을 시작해 주세요.");
    return;
  }
  setMode(mode);
}

function render() {
  applySettings();
  updateProjectPassageBar();
  if (state.mode === "vocabulary") {
    vocabularyFeature.renderAnalysis();
  }
  if (state.mode === "vocabulary-share") {
    vocabularyFeature.renderShare();
  }
  if (state.mode === "edit") {
    renderEditView();
  }
  if (state.mode === "present") {
    renderPresentView();
  }
  if (state.mode === "analysis") {
    renderAnalysisView();
  }
  if (state.mode === "passage-share") {
    renderPassageShareView();
  }
  presentToolsFeature?.notifyStateChange?.();
}

function renderAnalysisView() {
  if (!elements.sentenceAnalysisList || !elements.analysisLevelCount) {
    return;
  }

  if (elements.koreanTopicInput && elements.koreanTopicInput.value !== (state.koreanTopic || "")) {
    elements.koreanTopicInput.value = state.koreanTopic || "";
  }
  if (elements.koreanTopicShareToggle) {
    const isEnabled = Boolean(state.showKoreanTopicInShare);
    elements.koreanTopicShareToggle.setAttribute("aria-pressed", String(isEnabled));
    elements.koreanTopicShareToggle.classList.toggle("is-active", isEnabled);
    const toggleText = elements.koreanTopicShareToggle.querySelector(".toggle-text");
    if (toggleText) {
      toggleText.textContent = isEnabled ? "7단계 표시: ON" : "7단계 표시: OFF";
    }
  }

  const levelCount = clamp(2, Number(state.analysisLevelCount) || 3, 9);
  state.analysisLevelCount = levelCount;
  elements.analysisLevelCount.innerHTML = "";
  for (let count = 2; count <= 9; count += 1) {
    const option = document.createElement("option");
    option.value = String(count);
    option.textContent = `${count}단계`;
    option.selected = count === levelCount;
    elements.analysisLevelCount.appendChild(option);
  }

  elements.sentenceAnalysisList.innerHTML = "";
  state.sentences.forEach((sentence, sentenceIndex) => {
    sentence.abstractLevel = clamp(1, Number(sentence.abstractLevel) || 1, levelCount);
    sentence.connectiveIndexes = getSentenceConnectiveIndexes(sentence);

    const card = document.createElement("article");
    card.className = "sentence-analysis-card";
    const header = document.createElement("div");
    header.className = "analysis-card-header";
    const title = document.createElement("h3");
    title.textContent = `문장 ${sentenceIndex + 1}`;
    const levelButtons = document.createElement("div");
    levelButtons.className = "abstract-level-buttons";

    for (let level = 1; level <= levelCount; level += 1) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "abstract-level-button";
      button.classList.toggle("is-selected", sentence.abstractLevel === level);
      button.textContent = `${level}단계`;
      button.setAttribute("aria-pressed", String(sentence.abstractLevel === level));
      button.addEventListener("click", () => {
        sentence.abstractLevel = level;
        renderAnalysisView();
      });
      levelButtons.appendChild(button);
    }
    header.append(title, levelButtons);

    const text = document.createElement("p");
    text.className = "analysis-sentence-text";
    text.textContent = sentence.text;

    const connectiveLabel = document.createElement("p");
    connectiveLabel.className = "connective-label";
    connectiveLabel.append("연결어 선택");
    const connectiveHelp = document.createElement("span");
    connectiveHelp.className = "connective-help";
    connectiveHelp.textContent = "클릭: 색상 지정/전환 · Shift+클릭: 범위 선택";
    connectiveLabel.appendChild(connectiveHelp);

    const colorPicker = document.createElement("div");
    colorPicker.className = "connective-color-picker";
    const pickerLabel = document.createElement("span");
    pickerLabel.className = "connective-color-picker-label";
    pickerLabel.textContent = "강조 색상:";
    colorPicker.appendChild(pickerLabel);

    const activeColor = state.activeConnectiveColor || "yellow";
    const availableColors = [
      { key: "yellow", label: "노랑" },
      { key: "red", label: "빨강" },
      { key: "blue", label: "파랑" }
    ];
    availableColors.forEach(({ key, label }) => {
      const colorBtn = document.createElement("button");
      colorBtn.type = "button";
      colorBtn.className = "connective-color-btn";
      colorBtn.dataset.color = key;
      colorBtn.classList.toggle("is-active", activeColor === key);
      colorBtn.textContent = label;
      colorBtn.setAttribute("aria-pressed", String(activeColor === key));
      colorBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        state.activeConnectiveColor = key;
        renderAnalysisView();
      });
      colorPicker.appendChild(colorBtn);
    });
    connectiveLabel.appendChild(colorPicker);

    const words = document.createElement("div");
    words.className = "connective-word-list";
    getDisplayWords(sentence.text).forEach((word, wordIndex) => {
      const wordButton = document.createElement("button");
      wordButton.type = "button";
      wordButton.className = "connective-word";
      const color = getSentenceConnectiveColor(sentence, wordIndex);
      if (color) {
        wordButton.classList.add("is-selected", `is-selected-${color}`, `is-${color}`, `color-${color}`);
        wordButton.setAttribute("data-color", color);
      }
      wordButton.textContent = word;
      wordButton.setAttribute("aria-pressed", String(Boolean(color)));
      wordButton.addEventListener("click", (event) => {
        updateSentenceConnectiveIndexes(sentenceIndex, wordIndex, event.shiftKey);
      });
      words.appendChild(wordButton);
    });

    card.append(header, text, connectiveLabel, words);
    elements.sentenceAnalysisList.appendChild(card);
  });
}

function getSentenceConnectiveIndexes(sentence) {
  const wordCount = getDisplayWords(sentence.text).length;
  return [...new Set(Array.isArray(sentence.connectiveIndexes) ? sentence.connectiveIndexes : [])]
    .map((index) => Number(index))
    .filter((index) => Number.isInteger(index) && index >= 0 && index < wordCount)
    .sort((a, b) => a - b);
}

function getSentenceConnectiveColor(sentence, wordIndex) {
  const index = Number(wordIndex);
  const connectiveIndexes = getSentenceConnectiveIndexes(sentence);
  if (!connectiveIndexes.includes(index)) {
    return null;
  }
  const colorMap = sentence?.connectiveColors || {};
  const color = colorMap[index] ?? colorMap[String(index)];
  if (color === "red" || color === "blue" || color === "yellow") {
    return color;
  }
  return "yellow";
}

function getSentenceConnectiveColorsMap(sentence) {
  const connectiveIndexes = getSentenceConnectiveIndexes(sentence);
  const result = {};
  connectiveIndexes.forEach((index) => {
    result[index] = getSentenceConnectiveColor(sentence, index);
  });
  return result;
}

function updateSentenceConnectiveIndexes(sentenceIndex, wordIndex, useRange) {
  const sentence = state.sentences[sentenceIndex];
  if (!sentence) {
    return;
  }

  const selected = new Set(getSentenceConnectiveIndexes(sentence));
  const colorsMap = getSentenceConnectiveColorsMap(sentence);
  const anchor = state.connectiveSelectionAnchor;
  const activeColor = state.activeConnectiveColor || "yellow";

  if (useRange && anchor?.sentenceIndex === sentenceIndex) {
    const targetColor = activeColor;
    const start = Math.min(anchor.wordIndex, wordIndex);
    const end = Math.max(anchor.wordIndex, wordIndex);
    for (let index = start; index <= end; index += 1) {
      selected.add(index);
      colorsMap[index] = targetColor;
    }
  } else {
    const currentColor = getSentenceConnectiveColor(sentence, wordIndex);
    let nextColor = null;
    if (!currentColor) {
      nextColor = activeColor;
    } else if (currentColor === "yellow") {
      nextColor = "red";
    } else if (currentColor === "red") {
      nextColor = "blue";
    } else if (currentColor === "blue") {
      nextColor = null;
    } else {
      nextColor = activeColor;
    }

    if (nextColor) {
      selected.add(wordIndex);
      colorsMap[wordIndex] = nextColor;
    } else {
      selected.delete(wordIndex);
      delete colorsMap[wordIndex];
    }
  }

  sentence.connectiveIndexes = [...selected].sort((a, b) => a - b);
  sentence.connectiveColors = colorsMap;
  state.connectiveSelectionAnchor = { sentenceIndex, wordIndex };
  renderAnalysisView();
}

function renderPassageShareTopicBanner() {
  if (!elements.passageShareTopicBanner) return;

  const topic = (state.koreanTopic || "").trim();
  const shouldShow = Boolean(state.showKoreanTopicInShare && topic);

  if (!shouldShow) {
    elements.passageShareTopicBanner.classList.add("hidden");
    hidePassageShareTopicModal();
    return;
  }

  elements.passageShareTopicBanner.classList.remove("hidden");
  if (elements.passageShareTopicText) {
    elements.passageShareTopicText.textContent = topic;
  }

  const isRevealed = Boolean(state.isKoreanTopicRevealed);
  if (elements.passageShareTopicCard) {
    elements.passageShareTopicCard.classList.toggle("is-masked", !isRevealed);
    elements.passageShareTopicCard.classList.toggle("is-revealed", isRevealed);
    elements.passageShareTopicCard.setAttribute("aria-expanded", String(isRevealed));
  }

  if (elements.passageShareTopicMaskButton) {
    elements.passageShareTopicMaskButton.classList.toggle("hidden", !isRevealed);
  }

  if (elements.passageShareTopicHint) {
    const hintIcon = elements.passageShareTopicHint.querySelector(".hint-icon");
    const hintText = elements.passageShareTopicHint.querySelector(".hint-text");
    if (hintIcon && hintText) {
      if (isRevealed) {
        hintIcon.textContent = "🔍";
        hintText.textContent = "클릭하여 크게 보기 (T)";
      } else {
        hintIcon.textContent = "🔒";
        hintText.textContent = "클릭하여 주제 확인";
      }
    }
  }
}

function showPassageShareTopicModal() {
  const topic = (state.koreanTopic || "").trim();
  if (!state.showKoreanTopicInShare || !topic || !elements.passageShareTopicModal || !elements.passageShareTopicModalText) return;

  state.isKoreanTopicRevealed = true;
  renderPassageShareTopicBanner();

  elements.passageShareTopicModalText.textContent = topic;
  elements.passageShareTopicModal.classList.remove("hidden");
  scheduleTopicModalFit();
}

function hidePassageShareTopicModal() {
  if (!elements.passageShareTopicModal) return;
  elements.passageShareTopicModal.classList.add("hidden");
}

function togglePassageShareTopicModal() {
  if (!elements.passageShareTopicModal) return;
  if (elements.passageShareTopicModal.classList.contains("hidden")) {
    showPassageShareTopicModal();
  } else {
    hidePassageShareTopicModal();
  }
}

function scheduleTopicModalFit() {
  let pass = 0;
  const runPass = () => {
    adjustTopicModalFontSize();
    pass += 1;
    if (pass < 5) {
      requestAnimationFrame(runPass);
    }
  };
  requestAnimationFrame(runPass);
}

function adjustTopicModalFontSize() {
  if (!elements.passageShareTopicModal || elements.passageShareTopicModal.classList.contains("hidden")) {
    return;
  }
  const textEl = elements.passageShareTopicModalText;
  if (!textEl) return;

  textEl.style.removeProperty("font-size");

  const maxWidth = Math.max(300, window.innerWidth * 0.82);
  const maxHeight = Math.max(180, window.innerHeight * 0.52);

  const bounds = textEl.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;

  const style = window.getComputedStyle(textEl);
  const currentSize = parseFloat(style.fontSize) || 48;

  const widthRatio = maxWidth / bounds.width;
  const heightRatio = maxHeight / bounds.height;
  const ratio = Math.min(widthRatio, heightRatio);

  const targetSize = Math.max(24, Math.min(96, Math.floor(currentSize * ratio * 0.95)));
  textEl.style.setProperty("font-size", `${targetSize}px`, "important");
}

function renderPassageShareView() {
  if (!elements.passageShareContent) {
    return;
  }

  renderPassageShareTopicBanner();

  const isVisualMode = state.passageShareMode === "visual";
  const isOutlineMode = state.passageShareMode === "outline";
  const isPlainMode = state.passageShareMode === "plain";
  renderPassageShareLevelFilters();
  elements.plainShareModeButton.classList.toggle("is-active", isPlainMode);
  elements.visualShareModeButton.classList.toggle("is-active", isVisualMode);
  elements.outlineShareModeButton.classList.toggle("is-active", isOutlineMode);
  elements.plainShareModeButton.setAttribute("aria-pressed", String(isPlainMode));
  elements.visualShareModeButton.setAttribute("aria-pressed", String(isVisualMode));
  elements.outlineShareModeButton.setAttribute("aria-pressed", String(isOutlineMode));
  elements.passageShareHelper.textContent = isVisualMode
    ? "문장 순서를 유지한 줄글식 서술입니다. 한 단으로 표시되며, 단계는 글자색과 연결어 강조로 구분됩니다."
    : isOutlineMode
      ? "문장의 단계에 따라 열을 달리 배치하는 개조식 서술입니다. 모든 열의 글자 크기는 같고, 연결어는 노란색으로 강조됩니다."
      : "원문 보기입니다. 원하는 시각화 방식을 선택하면 단계와 연결어 강조가 적용됩니다.";

  const content = elements.passageShareContent;
  const savedScrollTop = content ? content.scrollTop : 0;
  content.innerHTML = "";
  // 보기 전환 시 이전 보기의 계산 크기와 캐시된 inline 값을 남기지 않는다.
  content.style.removeProperty("height");
  content.style.removeProperty("--passage-font-size");
  content.style.removeProperty("--passage-columns");
  content.className = `passage-share-content ${isVisualMode ? "visual-share-content" : isOutlineMode ? "outline-share-content" : "plain-share-content"}`;
  content.style.setProperty("--passage-columns", "1");
  content.style.setProperty("--outline-columns", String(state.analysisLevelCount));

  const hiddenLevels = new Set(state.hiddenPassageLevels);
  const hiddenSentences = new Set(state.hiddenPassageSentenceIndexes || []);
  const selectedSentences = new Set(state.selectedOutlineSentenceIndexes || []);

  if (elements.passageShareSentenceBar) {
    elements.passageShareSentenceBar.classList.toggle("hidden", !isOutlineMode);
    if (isOutlineMode) {
      updateOutlineSentenceSelectionVisuals();
    }
  }
  const outlineVisibleFontScale = isOutlineMode ? getOutlineVisibleFontScale(hiddenLevels) : 1;
  const outlineLanes = new Map();
  const outlineChildrenByParent = isOutlineMode ? getOutlineDirectChildren(state.sentences) : new Map();
  const outlineRootGroups = isOutlineMode ? getOutlineRootGroups(state.sentences, outlineChildrenByParent) : { bySentence: new Map(), count: 0 };
  state.outlineRootGroups = outlineRootGroups;
  const outlineParentByChild = new Map();
  outlineChildrenByParent.forEach((childIndexes, parentIndex) => {
    childIndexes.forEach((childIndex) => outlineParentByChild.set(childIndex, parentIndex));
  });
  state.outlineRelationChildren = outlineChildrenByParent;
  if (isOutlineMode) {
    // 0. 행 맨 앞(1열): 전등 스위치 모양의 ON/OFF 토글 열 헤더
    const switchHeader = document.createElement("div");
    switchHeader.className = "outline-switch-col-header";
    switchHeader.style.gridColumn = "1";
    switchHeader.style.gridRow = "1";
    switchHeader.innerHTML = `
      <div class="outline-switch-header-card" title="문장별 표시/숨김 스위치" aria-label="문장별 표시/숨김 스위치">
        <span class="switch-header-icon">💡</span>
      </div>
    `;
    content.appendChild(switchHeader);

    // 1. 단계별 헤더 카드 (1열은 스위치 열이므로 2열부터 N+1열까지 배치)
    for (let level = 1; level <= state.analysisLevelCount; level += 1) {
      const visual = getAbstractLevelVisualStyle(level, state.analysisLevelCount);
      const isHidden = hiddenLevels.has(level);
      const sentenceCount = state.sentences.filter(
        (sentence) => clamp(1, Number(sentence.abstractLevel) || 1, state.analysisLevelCount) === level
      ).length;

      let accentColor = visual.color;
      if (level === 3 && state.analysisLevelCount === 3) {
        accentColor = "#475569";
      }

      const header = document.createElement("div");
      header.className = "outline-level-header";
      header.dataset.abstractLevel = String(level);
      header.style.gridColumn = String(level + 1);
      header.style.gridRow = "1";
      header.style.setProperty("--outline-color", visual.color);
      header.style.setProperty("--outline-accent-color", accentColor);

      const card = document.createElement("div");
      card.className = `outline-level-card${isHidden ? " is-hidden-level" : ""}`;

      const left = document.createElement("div");
      left.className = "outline-level-left";

      const badge = document.createElement("span");
      badge.className = "outline-level-badge";
      badge.textContent = String(level);
      left.appendChild(badge);

      const info = document.createElement("div");
      info.className = "outline-level-info";

      const sub = document.createElement("span");
      sub.className = "outline-level-sub";
      sub.textContent = `LEVEL 0${level}`;
      info.appendChild(sub);

      const title = document.createElement("h3");
      title.className = "outline-level-title";
      title.textContent = `${level}단계`;
      info.appendChild(title);

      left.appendChild(info);
      card.appendChild(left);

      const countBadge = document.createElement("span");
      countBadge.className = "outline-level-count";
      countBadge.textContent = isHidden ? "숨김" : `${sentenceCount}문장`;
      card.appendChild(countBadge);

      header.appendChild(card);
      content.appendChild(header);
    }
  }

  state.sentences.forEach((sentence, originalIndex) => {
    const level = clamp(1, Number(sentence.abstractLevel) || 1, state.analysisLevelCount);
    const rowIndex = originalIndex + 2;

    const isHiddenByLevel = hiddenLevels.has(level);
    const isHiddenBySentence = hiddenSentences.has(originalIndex);

    // 개조식 모드: 행 맨 앞(1열)에 새로운 열을 추가하여 전등 스위치 모양의 ON/OFF 토글 배치
    if (isOutlineMode) {
      const switchCell = document.createElement("div");
      switchCell.className = "outline-sentence-switch-cell";
      switchCell.dataset.sentenceIndex = String(originalIndex);
      switchCell.style.gridColumn = "1";
      switchCell.style.gridRow = String(rowIndex);

      const lightSwitch = document.createElement("button");
      lightSwitch.type = "button";
      lightSwitch.className = `outline-light-switch ${isHiddenBySentence ? "is-off" : "is-on"}`;
      lightSwitch.title = isHiddenBySentence
        ? `문장 ${originalIndex + 1} 켜기 (클릭하여 보이기)`
        : `문장 ${originalIndex + 1} 끄기 (클릭하여 숨기기)`;
      lightSwitch.setAttribute("aria-label", `문장 ${originalIndex + 1} 전등 스위치 ${isHiddenBySentence ? "꺼짐" : "켜짐"}`);
      lightSwitch.setAttribute("aria-pressed", String(!isHiddenBySentence));
      lightSwitch.innerHTML = `
        <span class="switch-track">
          <span class="switch-thumb"></span>
        </span>
      `;
      lightSwitch.addEventListener("click", (event) => {
        event.stopPropagation();
        toggleOutlineSentenceHidden(originalIndex);
      });
      switchCell.appendChild(lightSwitch);
      content.appendChild(switchCell);
    }

    const sentenceElement = document.createElement(isOutlineMode ? "div" : "span");
    sentenceElement.className = isVisualMode ? "passage-visual-sentence" : isOutlineMode ? "passage-outline-sentence" : "passage-plain-sentence";
    sentenceElement.dataset.abstractLevel = String(level);
    sentenceElement.dataset.sentenceIndex = String(originalIndex);

    // 개조식 모드에서는 단계 숨김일 때만 카드 전체를 is-hidden 처리하며, 문장 단위 숨김은 카드를 투명 처리하여 빈 여백을 100% 보존함
    const isElementHidden = isOutlineMode ? isHiddenByLevel : (isHiddenByLevel || isHiddenBySentence);
    sentenceElement.classList.toggle("is-hidden", isElementHidden);
    sentenceElement.setAttribute("aria-hidden", String(isElementHidden || isHiddenBySentence));
    if (isOutlineMode) {
      sentenceElement.classList.toggle("is-sentence-hidden", isHiddenBySentence);
      sentenceElement.classList.toggle("is-selected", selectedSentences.has(originalIndex));
    }

    if (isVisualMode) {
      const visual = getAbstractLevelVisualStyle(level, state.analysisLevelCount);
      sentenceElement.style.setProperty("--abstract-scale", "1");
      sentenceElement.style.setProperty("--abstract-color", visual.color);
      sentenceElement.appendChild(createConnectiveMarkedText(sentence, true));
    } else if (isOutlineMode) {
      const visual = getAbstractLevelVisualStyle(level, state.analysisLevelCount);
      sentenceElement.style.setProperty("--outline-color", visual.color);
      sentenceElement.style.setProperty("--outline-card-scale", "1");
      // 1열은 전등 스위치 열이므로 문장 열은 level + 1, 행은 rowIndex (2행부터)
      sentenceElement.style.gridColumn = String(level + 1);
      sentenceElement.style.gridRow = String(rowIndex);
      const rootGroupIndex = outlineRootGroups.bySentence.get(originalIndex);
      if (Number.isInteger(rootGroupIndex)) {
        sentenceElement.classList.add("has-outline-group");
        sentenceElement.style.setProperty("--outline-group-hue", String(getOutlineGroupHue(rootGroupIndex, outlineRootGroups.count)));
      }
      sentenceElement.dataset.sentenceIndex = String(originalIndex);
      const parentIndex = outlineParentByChild.get(originalIndex);
      if (parentIndex !== undefined) {
        const parentLevel = clamp(1, Number(state.sentences[parentIndex].abstractLevel) || 1, state.analysisLevelCount);
        sentenceElement.classList.add("has-parent-relation");
        sentenceElement.style.setProperty("--relation-group-color", getAbstractLevelVisualStyle(parentLevel, state.analysisLevelCount).color);
      }
      if ((outlineChildrenByParent.get(originalIndex) || []).length > 0) {
        sentenceElement.classList.add("has-outgoing-relations");
        sentenceElement.style.setProperty("--relation-color", visual.color);
      }
      sentenceElement.classList.add("is-outline-focus-trigger");
      sentenceElement.title = "클릭하여 이 문장과 하위 단계 문장 크게 보기";
      sentenceElement.addEventListener("click", () => {
        if (!state.hiddenPassageSentenceIndexes?.includes(originalIndex)) {
          showOutlineDescendantFocus(originalIndex);
        }
      });
      sentenceElement.draggable = true;
      sentenceElement.addEventListener("dragstart", handleOutlineSentenceDragStart);
      sentenceElement.addEventListener("dragend", handleOutlineSentenceDragEnd);
      sentenceElement.addEventListener("dragover", handleOutlineSentenceDragOver);
      sentenceElement.addEventListener("dragleave", handleOutlineSentenceDragLeave);
      sentenceElement.addEventListener("drop", handleOutlineSentenceDrop);

      // 문장 본문 (문장 카드 내부의 번거로운 버튼은 제거하고 1열의 전등 스위치로 통합)
      const bodyEl = document.createElement("div");
      bodyEl.className = "outline-sentence-body";
      bodyEl.appendChild(createConnectiveMarkedText(sentence, true));
      sentenceElement.appendChild(bodyEl);
    } else {
      sentenceElement.appendChild(createConnectiveMarkedText(sentence, false));
    }

    content.appendChild(sentenceElement);
    if (!isOutlineMode && originalIndex < state.sentences.length - 1) {
      content.appendChild(document.createTextNode(" "));
    }
  });

  if (isOutlineMode) {
    applyOutlineHierarchySpacing();
    applyOutlineGroupStartAlignment();
    updateOutlineSentenceSelectionVisuals();
  }
  schedulePassageShareFit(true);
  if (savedScrollTop > 0 && content) {
    content.scrollTop = savedScrollTop;
  }
}

function applyOutlineHierarchySpacing() {
  const content = elements.passageShareContent;
  if (!content?.classList.contains("outline-share-content")) return;
  content.querySelectorAll(".passage-outline-sentence").forEach((card) => {
    card.style.marginBottom = "";
  });
}

function applyOutlineRootScaleSpacing(content) {
  if (!content) return;
  content.querySelectorAll(".passage-outline-sentence").forEach((card) => {
    card.style.marginBottom = "";
  });
}

function getOutlineReservedBottom(card) {
  const rect = card.getBoundingClientRect();
  const currentScale = Number.parseFloat(card.style.getPropertyValue("--outline-card-scale")) || 1;
  const unscaledHeight = rect.height / currentScale;
  const maximumScale = 1.6;
  return rect.top + (unscaledHeight * maximumScale);
}

function getOutlineDescendantIndexes(parentIndex) {
  const descendants = [];
  const visit = (index) => {
    (state.outlineRelationChildren?.get(index) || []).forEach((childIndex) => {
      descendants.push(childIndex);
      visit(childIndex);
    });
  };
  visit(parentIndex);
  return descendants;
}

function showOutlineDescendantFocus(parentIndex) {
  const content = elements.passageShareContent;
  if (!content?.classList.contains("outline-share-content")) return;
  content.querySelector(".outline-descendant-focus")?.remove();
  state.outlineFocusSentenceIndex = parentIndex;

  // 선택한 문장과 그 하위 단계 문장 인덱스 추출 (문장 원래 순서대로 정렬)
  const focusIndexes = [parentIndex, ...getOutlineDescendantIndexes(parentIndex)].sort((a, b) => a - b);
  const overlay = document.createElement("section");
  overlay.className = "outline-descendant-focus";

  const headerWrap = document.createElement("div");
  headerWrap.className = "outline-descendant-focus-header";

  const titleInfo = document.createElement("div");
  titleInfo.className = "outline-focus-title-info";
  const title = document.createElement("h3");
  title.textContent = "선택한 문장과 하위 단계 문장";
  const subtitle = document.createElement("p");
  subtitle.textContent = "개조식 서술의 단계별 계단식(Waterfall) 배치 방식으로 하위 문장 구조를 확대 표시합니다.";
  titleInfo.append(title, subtitle);

  const closeButton = document.createElement("button");
  closeButton.type = "button";
  closeButton.className = "button secondary compact outline-focus-close";
  closeButton.textContent = "전체 개조식 보기 (닫기)";
  closeButton.addEventListener("click", closeOutlineDescendantFocus);

  headerWrap.append(titleInfo, closeButton);
  overlay.appendChild(headerWrap);

  const grid = document.createElement("div");
  grid.className = "outline-focus-waterfall-grid";
  grid.style.setProperty("--outline-columns", String(state.analysisLevelCount));

  // 1. Image 2와 100% 동일한 단계별 헤더 카드 렌더링 (1단계부터 N단계까지 고정 열 배치)
  for (let level = 1; level <= state.analysisLevelCount; level += 1) {
    const visual = getAbstractLevelVisualStyle(level, state.analysisLevelCount);
    const countInFocus = focusIndexes.filter(
      (idx) => clamp(1, Number(state.sentences[idx].abstractLevel) || 1, state.analysisLevelCount) === level
    ).length;

    let accentColor = visual.color;
    if (level === 3 && state.analysisLevelCount === 3) {
      accentColor = "#475569";
    }

    const colHeader = document.createElement("div");
    colHeader.className = "outline-level-header";
    colHeader.style.gridColumn = String(level);
    colHeader.style.gridRow = "1";
    colHeader.style.setProperty("--outline-color", visual.color);
    colHeader.style.setProperty("--outline-accent-color", accentColor);

    const card = document.createElement("div");
    card.className = "outline-level-card";

    const left = document.createElement("div");
    left.className = "outline-level-left";

    const badge = document.createElement("span");
    badge.className = "outline-level-badge";
    badge.textContent = String(level);
    left.appendChild(badge);

    const info = document.createElement("div");
    info.className = "outline-level-info";

    const sub = document.createElement("span");
    sub.className = "outline-level-sub";
    sub.textContent = `LEVEL 0${level}`;
    info.appendChild(sub);

    const titleEl = document.createElement("h3");
    titleEl.className = "outline-level-title";
    titleEl.textContent = `${level}단계`;
    info.appendChild(titleEl);

    left.appendChild(info);
    card.appendChild(left);

    const countBadge = document.createElement("span");
    countBadge.className = "outline-level-count";
    countBadge.textContent = `${countInFocus}문장`;
    card.appendChild(countBadge);

    colHeader.appendChild(card);
    grid.appendChild(colHeader);
  }

  // 2. 문장 카드 배치: focusIndexes 순서대로 각 문장의 실제 단계 열 및 단독 행에 계단식 배치
  focusIndexes.forEach((sentenceIndex, seqIndex) => {
    const sentence = state.sentences[sentenceIndex];
    const level = clamp(1, Number(sentence.abstractLevel) || 1, state.analysisLevelCount);
    const visual = getAbstractLevelVisualStyle(level, state.analysisLevelCount);
    const rowIndex = seqIndex + 2;

    const card = document.createElement("article");
    card.className = "passage-outline-sentence outline-focus-sentence";
    if (sentenceIndex === parentIndex) {
      card.classList.add("is-focus-root");
    }
    card.style.gridColumn = String(level);
    card.style.gridRow = String(rowIndex);
    card.style.setProperty("--focus-color", visual.color);
    card.style.setProperty("--outline-color", visual.color);


    const bodyEl = document.createElement("div");
    bodyEl.className = "outline-sentence-body";
    bodyEl.appendChild(createConnectiveMarkedText(sentence, true));
    card.appendChild(bodyEl);

    grid.appendChild(card);
  });

  overlay.appendChild(grid);
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) closeOutlineDescendantFocus();
  });
  content.appendChild(overlay);
}

function closeOutlineDescendantFocus() {
  elements.passageShareContent?.querySelector(".outline-descendant-focus")?.remove();
  state.outlineFocusSentenceIndex = null;
}

function moveOutlineDescendantFocus(offset) {
  const currentIndex = state.outlineFocusSentenceIndex;
  if (!Number.isInteger(currentIndex)) return false;
  const targetIndex = currentIndex + offset;
  if (targetIndex < 0 || targetIndex >= state.sentences.length) return false;
  showOutlineDescendantFocus(targetIndex);
  return true;
}

function moveOutlineDescendantFocusWithinLevel(offset) {
  const currentIndex = state.outlineFocusSentenceIndex;
  if (!Number.isInteger(currentIndex)) return false;
  const currentLevel = clamp(1, Number(state.sentences[currentIndex].abstractLevel) || 1, state.analysisLevelCount);
  for (let index = currentIndex + offset; index >= 0 && index < state.sentences.length; index += offset) {
    const level = clamp(1, Number(state.sentences[index].abstractLevel) || 1, state.analysisLevelCount);
    if (level === currentLevel) {
      showOutlineDescendantFocus(index);
      return true;
    }
  }
  return false;
}

function getOutlineDirectChildren(sentences) {
  const childrenByParent = new Map();
  const hierarchyStack = [];

  sentences.forEach((sentence, index) => {
    const level = clamp(1, Number(sentence.abstractLevel) || 1, state.analysisLevelCount);
    while (hierarchyStack.length > 0 && hierarchyStack[hierarchyStack.length - 1].level >= level) {
      hierarchyStack.pop();
    }
    const parent = [...hierarchyStack].reverse().find((entry) => entry.level === level - 1);
    if (parent) {
      const children = childrenByParent.get(parent.index) || [];
      children.push(index);
      childrenByParent.set(parent.index, children);
    }
    hierarchyStack.push({ index, level });
  });

  return childrenByParent;
}

function getOutlineRootGroups(sentences, childrenByParent) {
  const bySentence = new Map();
  const rootIndexes = sentences
    .map((sentence, index) => ({ index, level: clamp(1, Number(sentence.abstractLevel) || 1, state.analysisLevelCount) }))
    .filter((item) => item.level === 1)
    .map((item) => item.index);
  const assignGroup = (index, groupIndex) => {
    bySentence.set(index, groupIndex);
    (childrenByParent.get(index) || []).forEach((childIndex) => assignGroup(childIndex, groupIndex));
  };
  rootIndexes.forEach((rootIndex, groupIndex) => assignGroup(rootIndex, groupIndex));
  return { bySentence, count: rootIndexes.length };
}

function getOutlineGroupHue(groupIndex, groupCount) {
  if (groupCount <= 1) return 210;
  return Math.round((groupIndex * 137.508 + 18) % 360);
}

function drawOutlineGroupBlocks() {
  const content = elements.passageShareContent;
  const groups = state.outlineRootGroups;
  if (!content?.classList.contains("outline-share-content") || !groups?.count) return;
  content.querySelectorAll(".outline-group-block").forEach((block) => block.remove());
  const contentRect = content.getBoundingClientRect();
  if (contentRect.width <= 0 || contentRect.height <= 0) return;
  const allCards = [...content.querySelectorAll(".passage-outline-sentence")];
  const rootCards = allCards
    .filter((card) => {
      const sentenceIndex = Number(card.dataset.sentenceIndex);
      return clamp(1, Number(state.sentences[sentenceIndex]?.abstractLevel) || 1, state.analysisLevelCount) === 1;
    })
    .sort((first, second) => Number(first.dataset.sentenceIndex) - Number(second.dataset.sentenceIndex));

  rootCards.forEach((rootCard, groupIndex) => {
    const cards = allCards
      .filter((card) => groups.bySentence.get(Number(card.dataset.sentenceIndex)) === groupIndex);
    if (cards.length === 0) return;
    const rects = cards.map((card) => card.getBoundingClientRect());
    // 카드의 화면 좌표를 내부 스크롤 컨테이너 좌표로 환산한다. 스크롤
    // 위치를 빼거나 보이는 높이로 자르면, 화면 밖 그룹의 배경이 사라진다.
    // 한 1단계 트리의 블록은 그 문장부터 다음 1단계 문장 직전까지다.
    // 카드 범위의 합집합을 쓰지 않으므로 서로 다른 트리의 배경이 겹치지 않는다.
    const rootRect = rootCard.getBoundingClientRect();
    const nextRootCard = rootCards[groupIndex + 1];
    const top = Math.max(0, rootRect.top - contentRect.top + content.scrollTop - 6);
    const lastGroupBottom = Math.max(...rects.map((rect) => rect.bottom - contentRect.top + content.scrollTop + 6));
    const nextGroupTop = nextRootCard
      ? nextRootCard.getBoundingClientRect().top - contentRect.top + content.scrollTop - 6
      : lastGroupBottom;
    const bottom = Math.max(top + rootRect.height + 6, nextGroupTop);
    const block = document.createElement("div");
    block.className = "outline-group-block";
    block.style.setProperty("--outline-group-hue", String(getOutlineGroupHue(groupIndex, groups.count)));
    block.style.top = `${top}px`;
    block.style.height = `${Math.max(0, bottom - top)}px`;
    content.prepend(block);
  });
}

function applyOutlineGroupStartAlignment() {
  const content = elements.passageShareContent;
  if (!content?.classList.contains("outline-share-content")) return;
  const cards = [...content.querySelectorAll(".passage-outline-sentence")];
  cards.forEach((card) => { card.style.marginTop = ""; });
}

function getOutlineVisibleFontScale(_hiddenLevels) {
  // 특정 단계의 문장을 화면에서 안 보이게 해도 남아있는 단계 문장의 글자 크기는 변경되지 않고 1배율(동일 크기)을 유지합니다.
  return 1;
}

function renderPassageShareLevelFilters() {
  const container = elements.passageShareLevelFilters;
  if (!container) return;

  const hiddenLevels = new Set(state.hiddenPassageLevels);
  container.innerHTML = "";
  const label = document.createElement("span");
  label.className = "passage-share-filter-label";
  label.textContent = "단계 표시 : 전체(0) | 단계 토글(1~n) | 문장 토글(Alt+숫자키)";
  container.appendChild(label);

  for (let level = 1; level <= state.analysisLevelCount; level += 1) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "passage-share-level-filter";
    button.classList.toggle("is-selected", hiddenLevels.has(level));
    button.setAttribute("aria-pressed", String(hiddenLevels.has(level)));
    button.textContent = `${level}단계(숫자키 ${level})`;
    button.title = `숫자키 ${level}: ${level}단계 문장 표시/숨김 | Alt+숫자키: 해당 문장만 표시/숨김`;
    button.addEventListener("click", () => {
      togglePassageShareLevel(level);
    });
    container.appendChild(button);
  }
}

function togglePassageShareLevel(level) {
  const nextHiddenLevels = new Set(state.hiddenPassageLevels);
  if (nextHiddenLevels.has(level)) {
    nextHiddenLevels.delete(level);
  } else {
    nextHiddenLevels.add(level);
  }
  state.hiddenPassageLevels = [...nextHiddenLevels].sort((a, b) => a - b);
  renderPassageShareLevelFilters();
  updatePassageShareLevelVisibility();
}

function showAllPassageShareLevels() {
  const hasHiddenLevels = state.hiddenPassageLevels.length > 0;
  const hasHiddenSentences = (state.hiddenPassageSentenceIndexes || []).length > 0;
  if (!hasHiddenLevels && !hasHiddenSentences) return;
  state.hiddenPassageLevels = [];
  state.hiddenPassageSentenceIndexes = [];
  renderPassageShareLevelFilters();
  if (state.passageShareMode === "outline") {
    renderPassageShareView();
  } else {
    updatePassageShareLevelVisibility();
  }
}

function handleOutlineSentenceSelect(event, currentIndex, checked) {
  let selected = new Set(state.selectedOutlineSentenceIndexes || []);
  const checkboxes = document.querySelectorAll(".outline-sentence-checkbox");
  const checkboxMap = new Map();
  checkboxes.forEach((cb) => {
    const idx = Number(cb.closest(".passage-outline-sentence")?.dataset.sentenceIndex);
    if (Number.isInteger(idx)) checkboxMap.set(idx, cb);
  });

  if (event.shiftKey && state.lastOutlineSentenceClickIndex !== null) {
    const from = Math.min(state.lastOutlineSentenceClickIndex, currentIndex);
    const to = Math.max(state.lastOutlineSentenceClickIndex, currentIndex);
    for (let i = from; i <= to; i += 1) {
      if (checked) {
        selected.add(i);
      } else {
        selected.delete(i);
      }
      const cb = checkboxMap.get(i);
      if (cb) cb.checked = checked;
    }
  } else {
    if (checked) {
      selected.add(currentIndex);
    } else {
      selected.delete(currentIndex);
    }
  }
  state.lastOutlineSentenceClickIndex = currentIndex;
  state.selectedOutlineSentenceIndexes = [...selected].sort((a, b) => a - b);
  updateOutlineSentenceSelectionVisuals();
}

function updateOutlineSentenceSelectionVisuals() {
  const hiddenCount = (state.hiddenPassageSentenceIndexes || []).length;
  if (elements.outlineSentenceStatusBadge) {
    elements.outlineSentenceStatusBadge.textContent = hiddenCount > 0 ? `숨김 ${hiddenCount}개` : "숨김 없음";
  }
  if (elements.outlineShowAllBtn) {
    elements.outlineShowAllBtn.disabled = hiddenCount === 0;
  }
}

function togglePassageShareSentence(sentenceIndex) {
  if (!Number.isInteger(sentenceIndex) || sentenceIndex < 0 || sentenceIndex >= state.sentences.length) {
    return;
  }
  const hidden = new Set(state.hiddenPassageSentenceIndexes || []);
  const isNowHidden = !hidden.has(sentenceIndex);
  if (isNowHidden) {
    hidden.add(sentenceIndex);
  } else {
    hidden.delete(sentenceIndex);
  }
  state.hiddenPassageSentenceIndexes = [...hidden].sort((a, b) => a - b);

  const content = elements.passageShareContent;
  if (content?.classList.contains("outline-share-content")) {
    const switchCell = content.querySelector(`.outline-sentence-switch-cell[data-sentence-index="${sentenceIndex}"]`);
    const switchBtn = switchCell?.querySelector(".outline-light-switch");
    const sentenceCard = content.querySelector(`.passage-outline-sentence[data-sentence-index="${sentenceIndex}"]`);
    if (switchBtn && sentenceCard) {
      if (isNowHidden) {
        switchBtn.classList.remove("is-on");
        switchBtn.classList.add("is-off");
        switchBtn.setAttribute("aria-pressed", "false");
        switchBtn.setAttribute("aria-label", `문장 ${sentenceIndex + 1} 전등 스위치 꺼짐`);
        switchBtn.title = `문장 ${sentenceIndex + 1} 켜기 (클릭하여 보이기)`;
        sentenceCard.classList.add("is-sentence-hidden");
        sentenceCard.setAttribute("aria-hidden", "true");
      } else {
        switchBtn.classList.remove("is-off");
        switchBtn.classList.add("is-on");
        switchBtn.setAttribute("aria-pressed", "true");
        switchBtn.setAttribute("aria-label", `문장 ${sentenceIndex + 1} 전등 스위치 켜짐`);
        switchBtn.title = `문장 ${sentenceIndex + 1} 끄기 (클릭하여 숨기기)`;
        sentenceCard.classList.remove("is-sentence-hidden");
        sentenceCard.setAttribute("aria-hidden", "false");
      }
      updateOutlineSentenceSelectionVisuals();
      return;
    }
  } else if (content) {
    const sentenceEl = content.querySelector(`[data-sentence-index="${sentenceIndex}"]`);
    if (sentenceEl) {
      const level = Number(sentenceEl.dataset.abstractLevel);
      const isHiddenByLevel = (state.hiddenPassageLevels || []).includes(level);
      const isHidden = isHiddenByLevel || isNowHidden;
      sentenceEl.classList.toggle("is-hidden", isHidden);
      sentenceEl.setAttribute("aria-hidden", String(isHidden));
      return;
    }
  }
  renderPassageShareView();
}

function toggleOutlineSentenceHidden(sentenceIndex) {
  togglePassageShareSentence(sentenceIndex);
}

function hideSelectedOutlineSentences() {
  if (!state.selectedOutlineSentenceIndexes || state.selectedOutlineSentenceIndexes.length === 0) return;
  const hidden = new Set(state.hiddenPassageSentenceIndexes || []);
  state.selectedOutlineSentenceIndexes.forEach((idx) => hidden.add(idx));
  state.hiddenPassageSentenceIndexes = [...hidden].sort((a, b) => a - b);

  const content = elements.passageShareContent;
  if (content?.classList.contains("outline-share-content")) {
    state.selectedOutlineSentenceIndexes.forEach((sentenceIndex) => {
      const switchCell = content.querySelector(`.outline-sentence-switch-cell[data-sentence-index="${sentenceIndex}"]`);
      const switchBtn = switchCell?.querySelector(".outline-light-switch");
      const sentenceCard = content.querySelector(`.passage-outline-sentence[data-sentence-index="${sentenceIndex}"]`);
      if (switchBtn) {
        switchBtn.classList.remove("is-on");
        switchBtn.classList.add("is-off");
        switchBtn.setAttribute("aria-pressed", "false");
        switchBtn.setAttribute("aria-label", `문장 ${sentenceIndex + 1} 전등 스위치 꺼짐`);
        switchBtn.title = `문장 ${sentenceIndex + 1} 켜기 (클릭하여 보이기)`;
      }
      if (sentenceCard) {
        sentenceCard.classList.add("is-sentence-hidden");
        sentenceCard.setAttribute("aria-hidden", "true");
      }
    });
    updateOutlineSentenceSelectionVisuals();
    return;
  }
  renderPassageShareView();
}

function showSelectedOutlineSentences() {
  if (!state.selectedOutlineSentenceIndexes || state.selectedOutlineSentenceIndexes.length === 0) return;
  const hidden = new Set(state.hiddenPassageSentenceIndexes || []);
  state.selectedOutlineSentenceIndexes.forEach((idx) => hidden.delete(idx));
  state.hiddenPassageSentenceIndexes = [...hidden].sort((a, b) => a - b);

  const content = elements.passageShareContent;
  if (content?.classList.contains("outline-share-content")) {
    state.selectedOutlineSentenceIndexes.forEach((sentenceIndex) => {
      const switchCell = content.querySelector(`.outline-sentence-switch-cell[data-sentence-index="${sentenceIndex}"]`);
      const switchBtn = switchCell?.querySelector(".outline-light-switch");
      const sentenceCard = content.querySelector(`.passage-outline-sentence[data-sentence-index="${sentenceIndex}"]`);
      if (switchBtn) {
        switchBtn.classList.remove("is-off");
        switchBtn.classList.add("is-on");
        switchBtn.setAttribute("aria-pressed", "true");
        switchBtn.setAttribute("aria-label", `문장 ${sentenceIndex + 1} 전등 스위치 켜짐`);
        switchBtn.title = `문장 ${sentenceIndex + 1} 끄기 (클릭하여 숨기기)`;
      }
      if (sentenceCard) {
        sentenceCard.classList.remove("is-sentence-hidden");
        sentenceCard.setAttribute("aria-hidden", "false");
      }
    });
    updateOutlineSentenceSelectionVisuals();
    return;
  }
  renderPassageShareView();
}

function showAllOutlineSentences() {
  if (!state.hiddenPassageSentenceIndexes || state.hiddenPassageSentenceIndexes.length === 0) return;
  state.hiddenPassageSentenceIndexes = [];
  const content = elements.passageShareContent;
  if (content?.classList.contains("outline-share-content")) {
    content.querySelectorAll(".outline-light-switch.is-off").forEach((btn) => {
      btn.classList.remove("is-off");
      btn.classList.add("is-on");
      btn.setAttribute("aria-pressed", "true");
      const idx = btn.closest(".outline-sentence-switch-cell")?.dataset.sentenceIndex;
      if (idx !== undefined) {
        btn.setAttribute("aria-label", `문장 ${Number(idx) + 1} 전등 스위치 켜짐`);
        btn.title = `문장 ${Number(idx) + 1} 끄기 (클릭하여 숨기기)`;
      }
    });
    content.querySelectorAll(".passage-outline-sentence.is-sentence-hidden").forEach((card) => {
      card.classList.remove("is-sentence-hidden");
      card.setAttribute("aria-hidden", "false");
    });
    updateOutlineSentenceSelectionVisuals();
    return;
  }
  renderPassageShareView();
}

function toggleSelectAllOutlineSentences() {
  if (state.selectedOutlineSentenceIndexes.length === state.sentences.length) {
    state.selectedOutlineSentenceIndexes = [];
  } else {
    state.selectedOutlineSentenceIndexes = state.sentences.map((_, i) => i);
  }
  updateOutlineSentenceSelectionVisuals();
}

function deselectAllOutlineSentences() {
  state.selectedOutlineSentenceIndexes = [];
  updateOutlineSentenceSelectionVisuals();
}

function updatePassageShareLevelVisibility() {
  const content = elements.passageShareContent;
  if (!content) return;

  const hiddenLevels = new Set(state.hiddenPassageLevels);
  const hiddenSentences = new Set(state.hiddenPassageSentenceIndexes || []);
  content.querySelectorAll("[data-abstract-level]").forEach((sentenceElement) => {
    const level = Number(sentenceElement.dataset.abstractLevel);
    const sentenceIndex = Number(sentenceElement.dataset.sentenceIndex);
    const isHiddenByLevel = hiddenLevels.has(level);
    const isHiddenBySentence = Number.isInteger(sentenceIndex) && hiddenSentences.has(sentenceIndex);
    const isHidden = isHiddenByLevel || isHiddenBySentence;
    sentenceElement.classList.toggle("is-hidden", isHidden);
    sentenceElement.setAttribute("aria-hidden", String(isHidden));
    if (sentenceElement.classList.contains("passage-outline-sentence")) {
      sentenceElement.style.setProperty("--outline-card-scale", "1");
    }
  });
  // 단계 필터는 표시 여부만 토글하며, 남아있는 단계 문장의 글자 크기는 변경되지 않고 유지됩니다.
}

function getAbstractLevelVisualStyle(level, levelCount) {
  if (levelCount <= 1) return { scale: 1, color: "#111827" };
  const ratio = (level - 1) / (levelCount - 1);
  if (ratio === 0) return { scale: 1, color: "#dc2626" };
  if (ratio === 1) return { scale: 1, color: "#111827" };
  if (levelCount === 3 && level === 2) return { scale: 1, color: "#2563eb" };
  const hue = Math.round(260 - ratio * 190);
  return { scale: 1, color: `hsl(${hue} 70% 40%)` };
}

function createConnectiveMarkedText(sentence, showConnectiveHighlight) {
  const wrapper = document.createElement("span");
  const selectedIndexes = new Set(getSentenceConnectiveIndexes(sentence));
  const words = getDisplayWords(sentence.text);
  words.forEach((word, index) => {
    const wordElement = document.createElement("span");
    wordElement.textContent = word;
    if (showConnectiveHighlight && selectedIndexes.has(index)) {
      const color = getSentenceConnectiveColor(sentence, index);
      wordElement.className = `passage-connective passage-connective-${color} is-${color}`;
    }
    wrapper.appendChild(wordElement);
    if (index < words.length - 1) wrapper.appendChild(document.createTextNode(" "));
  });
  return wrapper;
}

function schedulePassageShareFit(forceRecalculate = false) {
  if (!forceRecalculate) {
    requestAnimationFrame(() => fitPassageShare(false));
    return;
  }
  // 전체화면·보기 전환 직후에는 flex/grid 크기가 한 프레임 늦게 확정된다.
  // 두 번째 프레임에서 측정해야 이전 보기의 높이를 물려받지 않는다.
  requestAnimationFrame(() => requestAnimationFrame(() => fitPassageShare(true)));
}

function getPassageShareFitCacheKey(content, availableHeight) {
  const sentenceSignature = state.sentences
    .map((sentence) => `${sentence.abstractLevel}:${sentence.text}`)
    .join("\u0001");
  return [
    state.passageShareMode,
    state.passageShareMode === "outline" ? "" : state.hiddenPassageLevels.join(","),
    document.fullscreenElement === elements.passageShareView ? "fullscreen" : "window",
    Math.round(content.clientWidth),
    Math.round(availableHeight),
    state.analysisLevelCount,
    sentenceSignature
  ].join("\u0002");
}

function fitPassageShare(forceRecalculate = false) {
  if (state.mode !== "passage-share" || !elements.passageShareContent) return;

  const content = elements.passageShareContent;
  const availableHeight = Math.max(180, window.innerHeight - content.getBoundingClientRect().top - 28);
  const isVisualMode = state.passageShareMode === "visual";
  const isOutlineMode = state.passageShareMode === "outline";
  const baseSize = isVisualMode
    ? clamp(18, window.innerWidth * 0.028, 44)
    : isOutlineMode
      ? clamp(20, window.innerWidth * 0.016, 34)
      : clamp(15, window.innerWidth * 0.019, 28);
  const maxColumns = (isVisualMode || isOutlineMode) ? 1 : Math.min(12, Math.max(1, state.sentences.length));

  content.style.height = `${availableHeight}px`;
  const cacheKey = getPassageShareFitCacheKey(content, availableHeight);
  const cachedFit = state.passageShareFitCache.get(cacheKey);
  if (cachedFit && !forceRecalculate) {
    content.style.setProperty("--passage-font-size", `${cachedFit.fontSize}px`);
    content.style.setProperty("--passage-columns", String(cachedFit.columns));
    if (isOutlineMode) {
      applyOutlineHierarchySpacing();
      applyOutlineGroupStartAlignment();
      drawOutlineGroupBlocks();
    }
    return;
  }
  const maxFontSize = isVisualMode
    ? Math.min(200, Math.max(baseSize, window.innerWidth * 0.15, availableHeight * 0.45))
    : isOutlineMode
      ? Math.min(84, Math.max(baseSize, availableHeight * 0.12))
      : Math.min(120, Math.max(baseSize, availableHeight * 0.2));

  // 개조식 서술은 교실 발표용 화면이다. 모든 트리를 한 화면에 강제로
  // 밀어 넣어 글자가 지나치게 작아지는 것보다, 최소 가독성을 지키고
  // 필요한 경우 카드 영역만 스크롤하는 편이 낫다.
  const minimumFontSize = isOutlineMode ? clamp(18, window.innerWidth * 0.012, 24) : 4;
  const applyFontCandidate = (fontSize) => {
    content.style.setProperty("--passage-font-size", `${fontSize}px`);
    if (isOutlineMode) {
      applyOutlineHierarchySpacing();
      applyOutlineGroupStartAlignment();
    }
    content.style.setProperty("--passage-columns", "1");
    return content.scrollWidth <= content.clientWidth + 1
      && content.scrollHeight <= content.clientHeight + 1;
  };
  let fitted = false;
  if (isVisualMode || isOutlineMode) {
    // 1px씩 줄이며 수십 번 레이아웃을 다시 그리지 않고, 최대 약 7회의
    // 이분 탐색으로 가장 큰 읽기 가능한 글자 크기를 찾는다.
    let low = Math.ceil(minimumFontSize);
    let high = Math.floor(maxFontSize);
    let best = low;
    while (low <= high) {
      const fontSize = Math.floor((low + high) / 2);
      if (applyFontCandidate(fontSize)) {
        best = fontSize;
        fitted = true;
        low = fontSize + 1;
      } else {
        high = fontSize - 1;
      }
    }
    applyFontCandidate(fitted ? best : minimumFontSize);
  } else {
    for (let fontSize = Math.floor(maxFontSize); fontSize >= minimumFontSize && !fitted; fontSize -= 1) {
      content.style.setProperty("--passage-font-size", `${fontSize}px`);
      for (let columns = 1; columns <= maxColumns; columns += 1) {
        content.style.setProperty("--passage-columns", String(columns));
        const fitsWidth = content.scrollWidth <= content.clientWidth + 1;
        const fitsHeight = content.scrollHeight <= content.clientHeight + 1;
        if (fitsWidth && fitsHeight) {
          fitted = true;
          break;
        }
      }
    }
  }
  if (isOutlineMode) {
    applyOutlineHierarchySpacing();
    applyOutlineGroupStartAlignment();
    drawOutlineGroupBlocks();
  }
  if (state.passageShareFitCache.size >= 24) state.passageShareFitCache.clear();
  state.passageShareFitCache.set(cacheKey, {
    fontSize: Number.parseFloat(content.style.getPropertyValue("--passage-font-size")) || minimumFontSize,
    columns: Number.parseInt(content.style.getPropertyValue("--passage-columns"), 10) || 1
  });
}

function handleOutlineSentenceDragStart(event) {
  if (event.target.closest(".outline-sentence-toggle-btn") || event.target.closest(".outline-sentence-hidden-placeholder")) {
    event.preventDefault();
    return;
  }
  const sentenceIndex = Number(event.currentTarget.dataset.sentenceIndex);
  if (!Number.isInteger(sentenceIndex)) return;
  state.draggedOutlineSentenceIndex = sentenceIndex;
  event.currentTarget.classList.add("is-dragging");
  event.dataTransfer.effectAllowed = "move";
  event.dataTransfer.setData("text/plain", String(sentenceIndex));
}

function handleOutlineSentenceDragEnd(event) {
  event.currentTarget.classList.remove("is-dragging");
  document.querySelectorAll(".passage-outline-sentence.is-drop-target").forEach((item) => item.classList.remove("is-drop-target"));
  state.draggedOutlineSentenceIndex = null;
}

function handleOutlineSentenceDragOver(event) {
  event.preventDefault();
  if (Number(event.currentTarget.dataset.sentenceIndex) !== state.draggedOutlineSentenceIndex) {
    event.currentTarget.classList.add("is-drop-target");
  }
  event.dataTransfer.dropEffect = "move";
}

function handleOutlineSentenceDragLeave(event) {
  event.currentTarget.classList.remove("is-drop-target");
}

function handleOutlineSentenceDrop(event) {
  event.preventDefault();
  const sourceIndex = Number(event.dataTransfer.getData("text/plain") || state.draggedOutlineSentenceIndex);
  const targetIndex = Number(event.currentTarget.dataset.sentenceIndex);
  event.currentTarget.classList.remove("is-drop-target");
  if (!Number.isInteger(sourceIndex) || !Number.isInteger(targetIndex) || sourceIndex === targetIndex) return;

  const currentSentence = getCurrentSentence();
  const hiddenSentenceRefs = new Set((state.hiddenPassageSentenceIndexes || []).map((idx) => state.sentences[idx]).filter(Boolean));
  const selectedSentenceRefs = new Set((state.selectedOutlineSentenceIndexes || []).map((idx) => state.sentences[idx]).filter(Boolean));

  const [movedSentence] = state.sentences.splice(sourceIndex, 1);
  state.sentences.splice(targetIndex, 0, movedSentence);
  reindexSentences();

  state.hiddenPassageSentenceIndexes = state.sentences
    .map((s, idx) => (hiddenSentenceRefs.has(s) ? idx : null))
    .filter((idx) => idx !== null);
  state.selectedOutlineSentenceIndexes = state.sentences
    .map((s, idx) => (selectedSentenceRefs.has(s) ? idx : null))
    .filter((idx) => idx !== null);

  state.currentSentenceIndex = Math.max(0, state.sentences.indexOf(currentSentence));
  renderPassageShareView();
}

function getPassageShareUsedHeight(content) {
  const contentRect = content.getBoundingClientRect();
  const children = [...content.children];
  if (children.length === 0) return 0;
  const bottom = Math.max(...children.map((child) => child.getBoundingClientRect().bottom));
  return Math.max(0, bottom - contentRect.top);
}

function renderEditView() {
  const sentence = getCurrentSentence();
  if (!sentence) {
    return;
  }
  repairSentenceComponentIndices(sentence);

  elements.editProgress.textContent = getProgressText();
  elements.sentenceTextEditor.value = sentence.text;

  // 중요 문장 지정 버튼 렌더링
  const isImp = sentence.isImportant === true;
  elements.toggleImportantButton.classList.toggle("is-important", isImp);
  elements.toggleImportantButton.innerHTML = isImp ? "★ 중요 지정 해제" : "☆ 중요 문장 지정";

  renderEditLane(elements.majorEditLane, getComponentsByLane(sentence, "major"));
  renderEditLane(elements.minorEditLane, getComponentsByLane(sentence, "minor"));
  updateNavButtons();

  // 동적 크기 조절 (세로 스크롤 방지)
  adjustEditViewScale();

  // 포커스 복원 처리
  if (state.focusedComponentId) {
    const chip = elements.majorEditLane.querySelector(`[data-component-id="${state.focusedComponentId}"]`) ||
      elements.minorEditLane.querySelector(`[data-component-id="${state.focusedComponentId}"]`);
    const select = chip?.querySelector(".role-select") || chip?.querySelector(".custom-select");
    if (select) {
      select.focus();
    }
    state.focusedComponentId = null; // 초기화
  }
}

function adjustEditViewScale() {
  if (state.mode !== "edit") {
    return;
  }
  const editView = elements.editView;
  if (!editView) return;

  // 기본 인라인 스타일 초기화
  editView.style.removeProperty("--edit-font-size");
  editView.style.removeProperty("--edit-gap");

  let fontSize = 20;
  let gap = 16;
  let loopCount = 0;

  // 세로 스크롤바가 완전히 사라질 때까지 글자 크기와 줄간격을 점진적으로 축소
  while (document.documentElement.scrollHeight > window.innerHeight && fontSize > 8 && loopCount < 50) {
    fontSize -= 0.25;
    gap = Math.max(0, gap - 0.25);

    editView.style.setProperty("--edit-font-size", `${fontSize}px`);
    editView.style.setProperty("--edit-gap", `${gap}px`);
    loopCount++;
  }
}

function toggleImportantSentence() {
  pushHistoryState();
  const sentence = getCurrentSentence();
  if (!sentence) {
    return;
  }
  sentence.isImportant = !sentence.isImportant;
  render();
}

function updateSentenceText() {
  pushHistoryState();
  const sentence = getCurrentSentence();
  if (!sentence) {
    return;
  }
  const newText = elements.sentenceTextEditor.value.trim();
  if (!newText) {
    alert("문장 텍스트를 입력해 주세요.");
    return;
  }
  sentence.text = newText;
  sentence.wordCount = getPlainWords(newText).length;
  sentence.components = analyzeSentence(newText, state.currentSentenceIndex);
  sentence.connectiveIndexes = [];
  sentence.connectiveColors = {};

  reindexSentences();
  syncActivePassageToProject();

  render();
}

function insertNewSentence() {
  if (state.sentences.length === 0) {
    return;
  }
  pushHistoryState();
  const insertIndex = state.currentSentenceIndex + 1;
  const defaultText = "Insert new English sentence here.";
  const newSentence = {
    id: `sentence-inserted-${Date.now()}`,
    text: defaultText,
    isImportant: false,
    abstractLevel: 1,
    connectiveIndexes: [],
    connectiveColors: {},
    wordCount: getPlainWords(defaultText).length,
    components: analyzeSentence(defaultText, insertIndex)
  };

  state.sentences.splice(insertIndex, 0, newSentence);

  reindexSentences();

  state.currentSentenceIndex = insertIndex;
  state.minorRevealCount = 0;
  syncActivePassageToProject();

  render();
}

function deleteCurrentSentence() {
  if (state.sentences.length === 0) {
    return;
  }
  if (state.sentences.length <= 1) {
    alert("더 이상 문장을 삭제할 수 없습니다. 최소 하나의 문장이 필요합니다.");
    return;
  }

  if (!confirm("현재 문장을 정말 삭제하시겠습니까?")) {
    return;
  }

  pushHistoryState();
  state.sentences.splice(state.currentSentenceIndex, 1);
  reindexSentences();

  state.currentSentenceIndex = Math.max(0, Math.min(state.currentSentenceIndex, state.sentences.length - 1));
  state.minorRevealCount = 0;
  syncActivePassageToProject();

  render();
}

function renderEditLane(container, components) {
  container.innerHTML = "";
  components.forEach((component) => {
    container.appendChild(createEditChip(component));
  });
}

function createEditChip(component) {
  ensureModifierTarget(component);
  const chip = document.createElement("article");
  chip.className = "component-chip edit-chip";
  chip.draggable = true;
  chip.dataset.componentId = component.id;

  const handle = document.createElement("span");
  handle.className = "drag-handle";
  handle.textContent = "::";
  handle.setAttribute("aria-hidden", "true");

  const text = document.createElement("span");
  text.className = "component-text";
  text.textContent = component.text;

  chip.appendChild(handle);

  const customSelect = document.createElement("div");
  customSelect.className = "custom-select";
  customSelect.setAttribute("tabindex", "0");
  customSelect.dataset.componentId = component.id;

  const currentRole = ROLE_OPTIONS.find((r) => r.value === component.role);
  const prefixMap = {
    subject: "1. ",
    verb: "2. ",
    complement: "3. ",
    object: "4. ",
    adjective: "5. ",
    adverb: "6. "
  };

  const trigger = document.createElement("button");
  trigger.className = "custom-select-trigger";
  trigger.type = "button";
  trigger.setAttribute("aria-label", `${component.text} 성분 역할 선택`);
  trigger.textContent = (prefixMap[component.role] || "") + (currentRole?.label || "");
  customSelect.appendChild(trigger);

  const optionsList = document.createElement("ul");
  optionsList.className = "custom-select-options hidden";
  customSelect.appendChild(optionsList);

  const items = [];
  ROLE_OPTIONS.forEach((role) => {
    const li = document.createElement("li");
    li.className = "custom-option";
    if (role.value === component.role) {
      li.classList.add("selected");
    }
    li.dataset.value = role.value;

    const numPrefix = prefixMap[role.value] || "";
    li.textContent = numPrefix + role.label;
    optionsList.appendChild(li);
    items.push(li);

    li.addEventListener("mousedown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      updateComponentRole(component.id, role.value);
    });
    li.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      updateComponentRole(component.id, role.value);
    });
  });

  let isOpen = false;
  let tempValue = component.role;

  const documentClickHandler = (e) => {
    if (!customSelect.contains(e.target)) {
      closeDropdown(false);
    }
  };

  const openDropdown = () => {
    document.querySelectorAll(".custom-select-options").forEach((ul) => {
      if (ul !== optionsList) ul.classList.add("hidden");
    });
    optionsList.classList.remove("hidden");
    isOpen = true;
    tempValue = component.role;
    updateHighlights();
    setTimeout(() => {
      document.addEventListener("click", documentClickHandler);
    }, 0);
  };

  const closeDropdown = (apply = false) => {
    optionsList.classList.add("hidden");
    isOpen = false;
    document.removeEventListener("click", documentClickHandler);
    if (apply && tempValue !== component.role) {
      updateComponentRole(component.id, tempValue);
    } else {
      const tempRole = ROLE_OPTIONS.find((r) => r.value === component.role);
      trigger.textContent = (prefixMap[component.role] || "") + (tempRole?.label || "");
    }
  };

  const updateHighlights = () => {
    items.forEach((item) => {
      const isTemp = item.dataset.value === tempValue;
      item.classList.toggle("highlighted", isTemp);
    });
    const tempRole = ROLE_OPTIONS.find((r) => r.value === tempValue);
    trigger.textContent = (prefixMap[tempValue] || "") + (tempRole?.label || "");
  };

  trigger.addEventListener("click", (e) => {
    e.stopPropagation();
    if (isOpen) {
      closeDropdown(false);
    } else {
      openDropdown();
    }
  });

  customSelect.addEventListener("keydown", (e) => {
    const keyMap = {
      "1": "subject",
      "2": "verb",
      "3": "complement",
      "4": "object",
      "5": "adjective",
      "6": "adverb"
    };

    const targetRole = keyMap[e.key];
    if (targetRole) {
      e.preventDefault();
      e.stopPropagation();
      if (isOpen) {
        if (tempValue === targetRole) {
          closeDropdown(true);
        } else {
          tempValue = targetRole;
          updateHighlights();
        }
      } else {
        updateComponentRole(component.id, targetRole);
      }
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      e.stopPropagation();
      if (isOpen) {
        closeDropdown(true);
      } else {
        openDropdown();
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      if (isOpen) {
        closeDropdown(false);
      }
    } else if (e.key === "ArrowDown" && isOpen) {
      e.preventDefault();
      e.stopPropagation();
      const currentIndex = items.findIndex((item) => item.dataset.value === tempValue);
      const nextIndex = (currentIndex + 1) % items.length;
      tempValue = items[nextIndex].dataset.value;
      updateHighlights();
    } else if (e.key === "ArrowUp" && isOpen) {
      e.preventDefault();
      e.stopPropagation();
      const currentIndex = items.findIndex((item) => item.dataset.value === tempValue);
      const prevIndex = (currentIndex - 1 + items.length) % items.length;
      tempValue = items[prevIndex].dataset.value;
      updateHighlights();
    }
  });

  customSelect.addEventListener("focusout", (e) => {
    if (!customSelect.contains(e.relatedTarget)) {
      if (isOpen) {
        closeDropdown(false);
      }
    }
  });

  chip.appendChild(customSelect);

  chip.appendChild(text);

  if (component.lane === "minor") {
    const pinBtn = document.createElement("button");
    pinBtn.type = "button";
    pinBtn.className = "pin-order-btn";
    if (Number.isInteger(component.pinOrder) && component.pinOrder >= 1) {
      pinBtn.classList.add("pinned");
      pinBtn.innerHTML = `💡 <span class="pin-num">${component.pinOrder}</span>`;
      pinBtn.setAttribute("aria-label", `우선순위 ${component.pinOrder}번 해제`);
    } else {
      pinBtn.innerHTML = `💡`;
      pinBtn.setAttribute("aria-label", "우선순위 지정");
    }
    pinBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleComponentPin(component.id);
    });
    chip.appendChild(pinBtn);
  }

  if (component.role === "adjective") {
    chip.appendChild(createModifierTargetControl(component));
  }
  if (getComponentWords(component).length > 1) {
    chip.appendChild(createSplitControls(component));
  }
  chip.addEventListener("dragstart", handleDragStart);
  chip.addEventListener("dragend", handleDragEnd);
  return chip;
}

function toggleComponentPin(componentId) {
  const sentence = getCurrentSentence();
  if (!sentence) return;

  const minorComponents = getComponentsByLane(sentence, "minor");
  const component = minorComponents.find((item) => item.id === componentId);
  if (!component) return;

  if (Number.isInteger(component.pinOrder) && component.pinOrder >= 1) {
    const removedOrder = component.pinOrder;
    delete component.pinOrder;

    minorComponents.forEach((item) => {
      if (Number.isInteger(item.pinOrder) && item.pinOrder > removedOrder) {
        item.pinOrder -= 1;
      }
    });
  } else {
    const maxPin = minorComponents.reduce((max, item) => {
      return Number.isInteger(item.pinOrder) ? Math.max(max, item.pinOrder) : max;
    }, 0);
    component.pinOrder = maxPin + 1;
  }

  render();
}

function createSplitControls(component) {
  const wrapper = document.createElement("span");
  wrapper.className = "split-control";
  wrapper.addEventListener("mousedown", (event) => event.stopPropagation());
  wrapper.addEventListener("click", (event) => event.stopPropagation());

  const toggle = document.createElement("button");
  toggle.className = "chip-action";
  toggle.type = "button";
  toggle.textContent = "분리";
  toggle.setAttribute("aria-label", `${component.text}에서 분리할 단어 선택`);

  const panel = document.createElement("span");
  panel.className = "split-panel hidden";

  // Shift+클릭으로 직전 선택 단어와 현재 단어 사이를 범위 선택하기 위한 기준 인덱스.
  let lastSplitClickIndex = null;
  const splitCheckboxes = [];

  getComponentWords(component).forEach((word, index) => {
    const label = document.createElement("label");
    label.className = "split-word-option";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.value = String(index);
    splitCheckboxes[index] = checkbox;
    checkbox.addEventListener("click", (event) => {
      applyShiftRangeSelection(event, splitCheckboxes, index, lastSplitClickIndex, checkbox.checked);
      lastSplitClickIndex = index;
    });

    const wordText = document.createElement("span");
    wordText.textContent = word;

    label.append(checkbox, wordText);
    panel.appendChild(label);
  });

  const applyButton = document.createElement("button");
  applyButton.className = "chip-action split-apply";
  applyButton.type = "button";
  applyButton.textContent = "적용";
  applyButton.addEventListener("click", () => {
    const selectedIndexes = [...panel.querySelectorAll("input:checked")].map((input) => Number(input.value));
    splitSelectedWords(component.id, selectedIndexes);
  });
  panel.appendChild(applyButton);

  toggle.addEventListener("click", () => {
    panel.classList.toggle("hidden");
    adjustEditViewScale();
  });
  wrapper.append(toggle, panel);
  return wrapper;
}

function createModifierTargetControl(component) {
  const sentence = getCurrentSentence();
  const wrapper = document.createElement("span");
  wrapper.className = "modifier-control";
  wrapper.addEventListener("mousedown", (event) => event.stopPropagation());
  wrapper.addEventListener("click", (event) => event.stopPropagation());

  const title = document.createElement("span");
  title.className = "modifier-control-title";
  title.textContent = "수식 대상";
  wrapper.appendChild(title);

  const selectedIndexes = new Set(getModifierTargetIndexes(component));
  const ownIndexes = new Set(getIndexRange(component.startIndex, component.endIndex));
  const modifierCheckboxes = [];
  getDisplayWords(sentence?.text || "").forEach((word, index) => {
    if (ownIndexes.has(index)) {
      return;
    }
    const label = document.createElement("label");
    label.className = "modifier-word-option";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.value = String(index);
    checkbox.checked = selectedIndexes.has(index);
    modifierCheckboxes[index] = checkbox;
    checkbox.addEventListener("click", (event) => {
      // Shift+클릭이면 직전 클릭과 현재 사이의 체크박스 상태를 먼저 일괄로 바꾼다.
      // 형용사어 수식 대상은 change 시 즉시 renderEditView()로 재렌더되므로,
      // 여기서는 change를 따로 발생시키지 않고 아래 change 핸들러가
      // 한 번만 실행되면서 최종 선택 결과를 읽어 적용하게 한다.
      const lastIndex = state.lastModifierComponentId === component.id ? state.lastModifierClickIndex : null;
      applyShiftRangeSelection(event, modifierCheckboxes, index, lastIndex, checkbox.checked);
      state.lastModifierClickIndex = index;
      state.lastModifierComponentId = component.id;
    });
    checkbox.addEventListener("change", () => {
      const indexes = [...wrapper.querySelectorAll("input:checked")].map((input) => Number(input.value));
      updateModifierTargetWords(component.id, indexes);
    });

    const wordText = document.createElement("span");
    wordText.textContent = word;

    label.append(checkbox, wordText);
    wrapper.appendChild(label);
  });

  return wrapper;
}

// Shift+클릭 시 직전 클릭한 체크박스와 현재 체크박스 사이의 체크박스들을
// 현재 상태(checked)에 맞춰 함께 맞춘다.
// 주의: 형용사어 수식 대상처럼 change 시 renderEditView()로 패널이 통째로 재생성되는
// 경우, 중간에 change를 다시 발생시키면 참조 중인 체크박스가 화면에서 떨어져
// 나머지 반영이 끊긴다. 따라서 checked 값만 바꾸고, 최종 반영은 클릭된 체크박스의
// 기본 change 이벤트(wrapper 전체 :checked를 다시 읽음)에게 맡긴다(한 번만 실행).
function applyShiftRangeSelection(event, checkboxes, currentIndex, anchorIndex, checked) {
  if (!event.shiftKey || anchorIndex === null || anchorIndex === currentIndex) {
    return;
  }
  const from = Math.min(anchorIndex, currentIndex);
  const to = Math.max(anchorIndex, currentIndex);
  for (let index = from; index <= to; index += 1) {
    const box = checkboxes[index];
    if (box && index !== currentIndex && box.checked !== checked) {
      box.checked = checked;
    }
  }
}

function renderPresentView() {
  const sentence = getCurrentSentence();
  if (!sentence) {
    return;
  }
  repairSentenceComponentIndices(sentence);

  const isTitleOrSub = sentence.components.some(c => c.role === "title" || c.role === "subtitle");
  const hasMinor = sentence.components.some(c => c.lane === "minor");
  const isPureTitle = isTitleOrSub && !hasMinor;
  const minorComponents = getPresentMinorComponents(sentence);
  state.minorRevealCount = clamp(0, state.minorRevealCount, minorComponents.length);

  elements.presentProgress.textContent = getProgressText();
  elements.presentClickProgress.textContent = getPresentClickProgressText(sentence);
  renderImportantSidebar();
  updateNavButtons();

  if (isPureTitle) {
    setWordGrid(sentence);
    applySettings();
    elements.majorPresentLane.innerHTML = "";
    sentence.components.forEach((component) => {
      const chip = createPresentChip(component);
      elements.majorPresentLane.appendChild(chip);
    });
    elements.minorAnchorLane.innerHTML = "";
    elements.minorPresentLane.innerHTML = "";
    elements.emptyMinorNote.classList.add("hidden");

    const stage = document.querySelector(".presentation-stage");
    if (stage) {
      stage.querySelectorAll(".modifier-target-bracket").forEach((bracket) => bracket.remove());
    }

    schedulePresentationFit();
    return;
  }

  const majorComponents = getComponentsByLane(sentence, "major");
  const visibleMinorComponents = minorComponents.slice(0, state.minorRevealCount);

  setWordGrid(sentence);
  applySettings();
  renderMajorPresentLane(elements.majorPresentLane, majorComponents, visibleMinorComponents);
  elements.minorAnchorLane.innerHTML = "";
  renderMinorPresentRows(elements.minorPresentLane, minorComponents, state.minorRevealCount);
  renderModifierTargetBrackets(visibleMinorComponents);
  elements.emptyMinorNote.classList.add("hidden");

  schedulePresentationFit();
}

function renderImportantSidebar() {
  if (!elements.importantPresentNav) {
    return;
  }
  elements.importantPresentNav.innerHTML = "";

  let shortcutCounter = 1;
  state.sentences.forEach((sentence, idx) => {
    const btn = document.createElement("div");
    btn.className = "important-nav-item";
    if (idx === state.currentSentenceIndex) {
      btn.classList.add("active");
    }

    const isImp = sentence.isImportant === true;
    if (isImp) {
      btn.classList.add("important");
    }

    // 별표 토글 버튼 (클릭 시 중요 지정 여부 켜고 끔)
    const starBtn = document.createElement("button");
    starBtn.type = "button";
    starBtn.className = "star-toggle-btn";
    starBtn.textContent = isImp ? "★" : "☆";
    starBtn.setAttribute("aria-label", `${idx + 1}번 문장 중요도 설정 토글`);
    starBtn.addEventListener("click", (e) => {
      e.stopPropagation(); // 문장 이동 이벤트 전파 방지
      sentence.isImportant = !sentence.isImportant;
      render();
    });

    // 문장 번호 표시
    const numSpan = document.createElement("span");
    numSpan.className = "sentence-num";
    numSpan.textContent = String(idx + 1);

    // 단축 번호키 배지용 래퍼 컨테이너 (정렬 일관성 유지 목적)
    const badgeWrapper = document.createElement("div");
    badgeWrapper.className = "shortcut-badge-wrapper";

    if (isImp && shortcutCounter <= 9) {
      const shortcutBadge = document.createElement("span");
      shortcutBadge.className = "shortcut-badge";
      shortcutBadge.textContent = String(shortcutCounter);
      badgeWrapper.appendChild(shortcutBadge);
      shortcutCounter += 1;
    }

    btn.append(starBtn, numSpan, badgeWrapper);

    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      goToSentence(idx, 0);
    });

    elements.importantPresentNav.appendChild(btn);
  });
}

function renderMajorPresentLane(container, components, visibleMinorComponents = []) {
  container.innerHTML = "";
  components.forEach((component) => {
    const chip = createPresentChip(component, getVisibleModifierTargetIndexes(visibleMinorComponents));
    placeComponentOnGrid(chip, component);
    container.appendChild(chip);
  });
}

function renderMinorPresentRows(container, allComponents, revealCount = allComponents.length) {
  container.innerHTML = "";
  const sentence = getCurrentSentence();
  const totalRows = sentence ? getComponentsByLane(sentence, "minor").length : allComponents.length;

  const gap = Math.max(4, 12 - totalRows * 1.5);
  container.style.setProperty("--minor-gap", `${gap}px`);

  allComponents.forEach((component, index) => {
    const isRevealed = index < revealCount;
    const row = document.createElement("div");
    row.className = "minor-row";
    if (!isRevealed) {
      row.classList.add("is-unrevealed");
      row.setAttribute("aria-hidden", "true");
    }
    const hasBracket = isVisibleModifierTarget(component, allComponents);
    placeMinorRow(row, index, totalRows, hasBracket);
    const chip = createPresentChip(component);
    placeMinorComponentOnGrid(chip, component, index, getMinorAnchorPercent(component));
    if (isRevealed) {
      chip.draggable = true;
      chip.dataset.componentId = component.id;
      chip.addEventListener("dragstart", handlePresentMinorDragStart);
      chip.addEventListener("dragend", handlePresentMinorDragEnd);
    } else {
      chip.draggable = false;
      chip.tabIndex = -1;
    }
    row.appendChild(chip);
    container.appendChild(row);
  });
}

function placeMinorRow(row, rowIndex, totalRows, hasBracket = false) {
  const spacing = Math.max(50, 96 - totalRows * 8);
  const boxTop = getMinorBoxTop(rowIndex, totalRows);
  const extraHeight = hasBracket ? Math.max(40, Math.round(spacing * 0.55)) : 0;
  const rowHeight = spacing + extraHeight;
  row.style.setProperty("--minor-box-top", `${boxTop}px`);
  row.style.setProperty("--minor-row-height", `${rowHeight}px`);
  row.style.zIndex = String(100 - rowIndex);
}

function getMinorLaneMetrics() {
  const rect = elements.minorPresentLane.getBoundingClientRect();
  const style = getComputedStyle(elements.minorPresentLane);
  const padLeft = Number.parseFloat(style.paddingLeft) || 0;
  const padRight = Number.parseFloat(style.paddingRight) || 0;
  const left = rect.left + padLeft;
  const width = Math.max(1, rect.width - padLeft - padRight);
  return { left, width, right: left + width };
}



function createPresentChip(component, modifierTargetIndexes = new Set()) {
  const chip = document.createElement("span");
  chip.className = `component-chip present-chip ${ROLE_COLOR_CLASS[component.role]}`;
  if (component.role === "adjective") {
    chip.classList.add("modifier-chip");
  }
  chip.style.setProperty("--component-color", COMPONENT_PALETTE[component.role]);
  chip.dataset.componentId = component.id;
  chip.dataset.role = component.role;

  const text = document.createElement("span");
  text.className = "text-part";
  getComponentWords(component).forEach((word, index) => {
    const wordElement = document.createElement("span");
    wordElement.className = "present-word";
    const wordIndex = Number.isFinite(component.startIndex) ? component.startIndex + index : null;
    if (wordIndex !== null) {
      wordElement.dataset.wordIndex = String(wordIndex);
    }
    wordElement.textContent = word;
    text.appendChild(wordElement);
  });

  chip.appendChild(text);

  chip.addEventListener("click", (event) => {
    if (state.mode !== "present") {
      return;
    }
    event.stopPropagation();
    showElementDetail(component);
  });

  return chip;
}

function setWordGrid(sentence) {
  elements.app.style.setProperty("--word-count", Math.max(sentence.wordCount || 1, 1));
}

function placeComponentOnGrid(element, component) {
  const start = Number.isFinite(component.startIndex) ? component.startIndex + 1 : component.order;
  const end = Number.isFinite(component.endIndex) ? component.endIndex + 1 : start + 1;
  element.style.gridColumn = `${start} / ${Math.max(end, start + 1)}`;
}

function placeMinorComponentOnGrid(element, component, rowIndex, anchorPercent = getMinorAnchorPercent(component)) {
  element.style.setProperty("--anchor-percent", `${anchorPercent}%`);
  element.style.setProperty("--box-percent", `${anchorPercent}%`);
  element.style.setProperty("--connector-x", "50%");

  const sentence = getCurrentSentence();
  const totalRows = sentence ? getComponentsByLane(sentence, "minor").length : 1;
  const spacing = Math.max(50, 96 - totalRows * 8);
  const boxTop = Math.max(8, Math.round(spacing * 0.2));
  const approxGap = Math.max(4, 12 - totalRows * 1.5);
  const connectorLength = rowIndex * (spacing + approxGap) + boxTop + 10;
  element.style.setProperty("--connector-length", `${connectorLength}px`);
}

function getMinorBoxTop(rowIndex, totalRows) {
  const spacing = Math.max(50, 96 - totalRows * 8);
  return Math.max(8, Math.round(spacing * 0.2));
}

function getAdverbAnchorIndex(component) {
  if (Number.isFinite(component?.anchorIndex)) {
    return component.anchorIndex;
  }
  return Number.isFinite(component?.startIndex) ? component.startIndex : (component?.order || 1) - 1;
}

function doesComponentMatchDisplayWords(displayWords, startIndex, compWords) {
  if (!Number.isInteger(startIndex) || startIndex < 0 || compWords.length === 0 || startIndex + compWords.length > displayWords.length) {
    return false;
  }
  return compWords.every((word, offset) => {
    const sentenceWord = displayWords[startIndex + offset];
    if (sentenceWord === word) {
      return true;
    }
    const sentenceCore = getWordCore(sentenceWord).toLowerCase();
    const compCore = getWordCore(word).toLowerCase();
    return Boolean(sentenceCore && compCore && sentenceCore === compCore);
  });
}

function repairSentenceComponentIndices(sentence) {
  if (!sentence || !sentence.text || !Array.isArray(sentence.components) || sentence.components.length === 0) {
    return;
  }

  const displayWords = getDisplayWords(sentence.text);
  if (displayWords.length === 0) {
    return;
  }

  const claimed = new Set();
  const mismatched = [];

  sentence.components.forEach((component) => {
    if (!component || component.role === "title" || component.role === "subtitle") {
      return;
    }
    const compWords = getComponentWords(component);
    if (doesComponentMatchDisplayWords(displayWords, component.startIndex, compWords)) {
      const expectedEnd = component.startIndex + compWords.length;
      if (component.endIndex !== expectedEnd) {
        component.endIndex = expectedEnd;
      }
      for (let idx = component.startIndex; idx < expectedEnd; idx += 1) {
        claimed.add(idx);
      }
      return;
    }
    mismatched.push({ component, compWords });
  });

  if (mismatched.length === 0) {
    return;
  }

  mismatched.forEach(({ component, compWords }) => {
    const candidates = [];
    for (let start = 0; start <= displayWords.length - compWords.length; start += 1) {
      if (doesComponentMatchDisplayWords(displayWords, start, compWords)) {
        candidates.push(start);
      }
    }
    if (candidates.length === 0) {
      return;
    }

    const unclaimedCandidates = candidates.filter((start) => {
      for (let offset = 0; offset < compWords.length; offset += 1) {
        if (claimed.has(start + offset)) {
          return false;
        }
      }
      return true;
    });

    const pool = unclaimedCandidates.length > 0 ? unclaimedCandidates : candidates;
    let chosenStart = pool[0];
    if (pool.length > 1 && Number.isFinite(component.startIndex)) {
      chosenStart = pool.reduce((best, candidate) => {
        return Math.abs(candidate - component.startIndex) < Math.abs(best - component.startIndex) ? candidate : best;
      }, pool[0]);
    }

    if (
      component.lane === "minor" &&
      component.pinnedAnchor === true &&
      !Number.isFinite(component.anchorIndex) &&
      Number.isFinite(component.startIndex)
    ) {
      component.anchorIndex = component.startIndex;
    }

    component.startIndex = chosenStart;
    component.endIndex = chosenStart + compWords.length;
    for (let idx = chosenStart; idx < component.endIndex; idx += 1) {
      claimed.add(idx);
    }
  });
}

function getMinorAnchorPercent(component) {
  const slots = getMinorSlots();
  if (slots.length === 0) {
    return 50;
  }

  if (component.role === "adjective") {
    return getModifierTargetCenterPercent(component);
  }

  const slot = getClosestSlot(getAdverbAnchorIndex(component));
  return slot.percent;
}

function getComponentCenterPercent(component) {
  const slots = getMinorSlots();
  const startIndex = Number.isFinite(component.startIndex) ? component.startIndex : component.order - 1;
  const endIndex = Number.isFinite(component.endIndex) ? component.endIndex : startIndex + 1;
  const startSlot = getClosestSlot(startIndex);
  const endSlot = getClosestSlot(endIndex);
  return Math.round(((startSlot.percent + endSlot.percent) / 2) * 10) / 10;
}

function getModifierTargetCenterPercent(component) {
  const indexes = getModifierTargetIndexes(component);
  if (indexes.length === 0) {
    return getClosestSlot(Number.isFinite(component.startIndex) ? component.startIndex : component.order - 1).percent;
  }

  const metrics = getMinorLaneMetrics();
  const targetWords = getVisibleWordElementsByIndexes(indexes);

  if (metrics.width && targetWords.length > 0) {
    const left = Math.min(...targetWords.map((word) => word.getBoundingClientRect().left));
    const right = Math.max(...targetWords.map((word) => word.getBoundingClientRect().right));
    const center = (left + right) / 2;
    // 화살표는 수식 대상(주요소 포함)의 밑줄 정가운데를 정확히 가리켜야 한다.
    // 가장자리 보정(edge clamp)은 화살표를 안쪽으로 당겨 밑줄 중앙을 벗어나게 하므로 적용하지 않는다.
    // 박스가 화면 밖으로 나가는 문제는 clampMinorBoxes와 연결선 확장으로 따로 처리된다.
    const percent = ((center - metrics.left) / metrics.width) * 100;
    return Math.round(clamp(0, percent, 100) * 10) / 10;
  }

  const percents = indexes.map((index) => {
    const startSlot = getClosestSlot(index);
    const endSlot = getClosestSlot(index + 1);
    return (startSlot.percent + endSlot.percent) / 2;
  });
  return Math.round((percents.reduce((sum, percent) => sum + percent, 0) / percents.length) * 10) / 10;
}

function getPlainWords(sentenceText) {
  return getDisplayWords(sentenceText).map(getWordCore).filter(Boolean);
}

function getComponentWords(component) {
  return getDisplayWords(component.text);
}

function getDisplayWords(text) {
  const normalizedText = normalizeApostrophes(text);
  const words = normalizedText.match(/["'“‘(\[]*[A-Za-z0-9\-\u2011\u2012\u2013\u2014\u2015\u2212]+(?:'[A-Za-z0-9\-\u2011\u2012\u2013\u2014\u2015\u2212]+)?["'”’)\].,!?;:]*/g) || [];
  const mergedWords = mergeContractionFragments(words);
  return mergedWords.length > 0 ? mergedWords : [normalizedText].filter(Boolean);
}

function getWordCore(word) {
  return normalizeApostrophes(word).match(/[A-Za-z0-9\-\u2011\u2012\u2013\u2014\u2015\u2212]+(?:'[A-Za-z0-9\-\u2011\u2012\u2013\u2014\u2015\u2212]+)?/)?.[0] || "";
}

function normalizeApostrophes(text) {
  return String(text || "").replace(APOSTROPHE_LIKE_PATTERN, "'");
}

function mergeContractionFragments(words) {
  const mergedWords = [];
  words.forEach((word) => {
    const previous = mergedWords[mergedWords.length - 1];
    const suffixMatch = word.match(/^([A-Za-z]+)([.,!?;:]*)$/);
    const previousMatch = previous?.match(/^(.+?[A-Za-z])([.,!?;:]*)$/);
    const suffix = suffixMatch?.[1]?.toLowerCase();
    if (previousMatch && suffixMatch && CONTRACTION_SUFFIXES.has(suffix) && previousMatch[2] === "") {
      mergedWords[mergedWords.length - 1] = `${previousMatch[1]}'${suffixMatch[1]}${suffixMatch[2]}`;
      return;
    }
    mergedWords.push(word);
  });
  return mergedWords;
}

function getMinorSlots() {
  if (state.minorSlots.length > 0) {
    return state.minorSlots;
  }

  const sentence = getCurrentSentence();
  const wordCount = Math.max(sentence?.wordCount || 1, 1);
  return Array.from({ length: wordCount + 1 }, (_, index) => ({
    index,
    percent: Math.round((index / wordCount) * 1000) / 10
  }));
}

function getClosestSlot(index) {
  const slots = getMinorSlots();
  const containingMiddle = slots.find((slot) => (
    slot.side === "middle" &&
    Number.isFinite(slot.rangeMin) &&
    Number.isFinite(slot.rangeMax) &&
    slot.rangeMin < slot.rangeMax &&
    index > slot.rangeMin &&
    index < slot.rangeMax
  ));
  if (containingMiddle) {
    return containingMiddle;
  }

  const containingEdge = slots.find((slot) => (
    (slot.side === "start" || slot.side === "end") &&
    slot.rangeMin !== undefined &&
    slot.rangeMax !== undefined &&
    index > slot.rangeMin &&
    index < slot.rangeMax
  ));
  if (containingEdge) {
    return containingEdge;
  }

  return slots.reduce((closest, slot) => {
    return Math.abs(slot.index - index) < Math.abs(closest.index - index) ? slot : closest;
  }, slots[0]);
}

function rebuildMinorSlotsFromWords() {
  const slotRect = getMinorLaneMetrics();
  const wordElements = [...elements.majorPresentLane.querySelectorAll(".present-word")];
  const sentence = getCurrentSentence();
  if (!slotRect.width || wordElements.length === 0 || !sentence) {
    state.minorSlots = [];
    return;
  }

  const wordRects = wordElements.map((element) => element.getBoundingClientRect());
  // 슬롯 인덱스는 원문 전체 단어 인덱스(data-word-index) 기준이어야 종요소의 startIndex와 맞아떨어진다.
  const wordIndexes = wordElements.map((element, index) => {
    const value = Number(element.dataset.wordIndex);
    return Number.isFinite(value) ? value : index;
  });
  const firstIndex = wordIndexes[0];
  const lastIndex = wordIndexes[wordIndexes.length - 1];
  const minWordIndex = Math.min(...wordIndexes);
  const maxWordIndex = Math.max(...wordIndexes);
  const slots = [];
  const first = wordRects[0];
  const last = wordRects[wordRects.length - 1];
  const edgeGap = getMajorEdgeGap();
  const boxGuardPx = clamp(16, slotRect.width * 0.02, 56);
  const stageMinX = slotRect.left + boxGuardPx + 14;
  const stageMaxX = slotRect.right - boxGuardPx - 14;
  const pxToSlotPercent = (px) => Math.round(clamp(0, ((px - slotRect.left) / slotRect.width) * 100, 100) * 10) / 10;

  // 가장자리 점이 첫/마지막 단어와 절대 겹치지 않도록, 단어 경계에서 떨어뜨릴 최소 간격(px).
  // 점(::before) 지름 18px의 절반 + 여유. 주요소 글씨가 클수록(짧은 문장) 더 크게 잡아
  // 큰 글자 옆에서도 점이 단어 위로 올라타지 않게 한다.
  const dotClearance = getMinorDotClearance();

  // 문장 맨 앞 슬롯 (첫 단어 앞)
  // 점은 제일 먼저 "첫 단어 왼쪽 경계 - clearance" 위치에 둔다(점 중심 기준).
  // 그보다 더 왼쪽(edgeGap)이 필요하면 더 왼쪽에 두되, 화면(슬롯 영역) 밖으로는 나가지 않는다.
  const startClearancePx = first.left - dotClearance;
  const startTargetPx = Math.min(startClearancePx, first.left - edgeGap);
  const startMaxX = Math.max(stageMinX, startClearancePx);
  const startMinX = Math.min(stageMinX, startMaxX);
  slots.push({
    index: firstIndex - 0.5,
    side: "start",
    rangeMin: firstIndex === minWordIndex ? -Infinity : undefined,
    rangeMax: firstIndex === minWordIndex ? firstIndex : undefined,
    percent: clampEdgeSlotPercent(startTargetPx, startClearancePx, slotRect, "start"),
    minPercent: pxToSlotPercent(startMinX),
    maxPercent: pxToSlotPercent(startMaxX)
  });

  // 단어와 단어 사이 슬롯: 양쪽 주요소 단어의 원문 인덱스 중간값으로 표시
  wordRects.forEach((rect, index) => {
    const nextRect = wordRects[index + 1];
    if (!nextRect) {
      return;
    }
    slots.push({
      index: (wordIndexes[index] + wordIndexes[index + 1]) / 2,
      side: "middle",
      rangeMin: wordIndexes[index],
      rangeMax: wordIndexes[index + 1],
      percent: rectXToPercent((rect.right + nextRect.left) / 2, slotRect),
      minPercent: pxToSlotPercent(stageMinX),
      maxPercent: pxToSlotPercent(stageMaxX)
    });
  });

  // 문장 맨 뒤 슬롯 (마지막 단어 뒤)
  // 점은 제일 먼저 "마지막 단어 오른쪽 경계 + clearance" 위치에 둔다.
  // 그보다 더 오른쪽(edgeGap)이 필요하면 더 오른쪽에 두되, 화면 밖으로는 나가지 않는다.
  const endClearancePx = last.right + dotClearance;
  const endTargetPx = Math.max(endClearancePx, last.right + edgeGap);
  const endMinX = Math.min(stageMaxX, endClearancePx);
  const endMaxX = Math.max(stageMaxX, endMinX);
  slots.push({
    index: lastIndex + 0.5,
    side: "end",
    rangeMin: lastIndex === maxWordIndex ? lastIndex : undefined,
    rangeMax: lastIndex === maxWordIndex ? Infinity : undefined,
    percent: clampEdgeSlotPercent(endTargetPx, endClearancePx, slotRect, "end"),
    minPercent: pxToSlotPercent(endMinX),
    maxPercent: pxToSlotPercent(endMaxX)
  });

  state.minorSlots = slots;
}

function rectXToPercent(x, rect) {
  const edgeGuard = (getStageEdgeGuard(rect) / rect.width) * 100;
  return Math.round(clamp(edgeGuard, ((x - rect.left) / rect.width) * 100, 100 - edgeGuard) * 10) / 10;
}

// 가장자리 점(문장 맨앞/맨뒤 슬롯)의 percent를 계산한다.
// 핵심 규칙: 점은 반드시 첫 단어보다 왼쪽 / 마지막 단어보다 오른쪽(clearancePx)에 있어야 한다.
// 점이 슬롯 영역(화면) 밖으로 나가면 안 되므로, 그 때만 화면 경계(박스 여백 + 점 반지름 여유 포함)로 당긴다.
// 단어와의 겹침 방지를 최우선으로 하되, 화면을 벗어나지 않게만 보정한다.
function clampEdgeSlotPercent(targetPx, clearancePx, rect, side) {
  const boxGuardPx = clamp(16, rect.width * 0.02, 56);
  const edgePadPx = boxGuardPx + 14;
  const minX = rect.left + edgePadPx;
  const maxX = rect.right - edgePadPx;

  let valuePx;
  if (side === "start") {
    // 첫 단어 왼쪽 clearance 위치를 목표로 하되, 화면 왼쪽 경계(minX)보다는 오른쪽이어야 한다.
    // 단, clearancePx보다 오른쪽으로는 가지 않는다(단어와 겹침 방지).
    valuePx = Math.max(minX, Math.min(targetPx, clearancePx));
  } else {
    // 마지막 단어 오른쪽 clearance 위치를 목표로 하되, 화면 오른쪽 경계(maxX)보다는 왼쪽이어야 한다.
    valuePx = Math.min(maxX, Math.max(targetPx, clearancePx));
  }

  const percent = ((valuePx - rect.left) / rect.width) * 100;
  return Math.round(clamp(0, percent, 100) * 10) / 10;
}

// 가장자리 점과 단어 사이 최소 간격(px). 점 반지름(9px) + 여유 + 글씨 크기 비례.
// 주요소 글씨가 매우 클 때도 점이 첫/마지막 글자 위로 겹치지 않도록 글씨 크기에 비례시킨다.
function getMinorDotClearance() {
  const majorSize = Number.parseFloat(getComputedStyle(elements.app).getPropertyValue("--font-major-current")) || 56;
  return Math.round(clamp(20, 14 + majorSize * 0.32, 160));
}

function getMajorEdgeGap() {
  const currentSize = Number.parseFloat(getComputedStyle(elements.app).getPropertyValue("--font-major-current")) || 56;
  return clamp(28, currentSize * 1.45, 320);
}

function getStageEdgeGuard(rect) {
  return clamp(80, rect.width * 0.08, 180);
}

function getCurrentSentence() {
  return state.sentences[state.currentSentenceIndex] || null;
}

function getComponentsByLane(sentence, lane) {
  return sentence.components
    .filter((component) => component.lane === lane)
    .sort((a, b) => a.order - b.order);
}

function getPresentMinorComponents(sentence) {
  if (!sentence) {
    return [];
  }
  return sentence.components
    .filter((component) => component.lane === "minor")
    .sort((a, b) => {
      const pinA = Number.isInteger(a.pinOrder) ? a.pinOrder : Infinity;
      const pinB = Number.isInteger(b.pinOrder) ? b.pinOrder : Infinity;
      if (pinA !== pinB) {
        return pinA - pinB;
      }
      return a.order - b.order;
    });
}

function getProgressText() {
  if (state.sentences.length === 0) {
    return "0 / 0";
  }
  return `${state.currentSentenceIndex + 1} / ${state.sentences.length}`;
}

function getPresentClickProgressText(sentence = getCurrentSentence()) {
  if (!sentence) {
    return "0 / 0";
  }
  const totalClicks = Math.max(1, getPresentMinorComponents(sentence).length + 1);
  const currentClick = clamp(1, state.minorRevealCount + 1, totalClicks);
  return `${currentClick} / ${totalClicks}`;
}

function goToSentence(index, revealCount = 0) {
  if (state.sentences.length === 0) {
    return;
  }
  if (state.mode === "edit") {
    applyPendingEdits();
  }
  state.currentSentenceIndex = Math.max(0, Math.min(index, state.sentences.length - 1));
  state.minorRevealCount = clamp(0, revealCount, getCurrentMinorCount());
  render();
}

function reindexSentences() {
  state.sentences.forEach((sentence, index) => {
    sentence.id = `sentence-${index + 1}`;
    // 성분마다 고유한 id를 부여한다. (배열 순서 기반이라 중복이 생기지 않는다)
    sentence.components.forEach((component, componentIndex) => {
      component.id = `s${index + 1}-c${componentIndex + 1}`;
    });
  });
  state.passageText = state.sentences.map((s) => s.text).join(" ");
  if (elements.passageInput) {
    elements.passageInput.value = state.passageText;
  }
}

function getCurrentMinorCount() {
  const sentence = getCurrentSentence();
  return sentence ? getComponentsByLane(sentence, "minor").length : 0;
}

function getModifierTargetOptions(component) {
  const sentence = getCurrentSentence();
  if (!sentence) {
    return [];
  }

  const preferred = sentence.components
    .filter((target) => target.id !== component.id && target.role !== "verb" && target.lane === "major")
    .sort(compareComponentsBySentenceOrder);

  if (preferred.length > 0) {
    return preferred;
  }

  return sentence.components
    .filter((target) => target.id !== component.id)
    .sort(compareComponentsBySentenceOrder);
}

function compareComponentsBySentenceOrder(a, b) {
  const aIndex = Number.isFinite(a.startIndex) ? a.startIndex : a.order;
  const bIndex = Number.isFinite(b.startIndex) ? b.startIndex : b.order;
  return aIndex - bIndex;
}

function updateModifierTarget(componentId, targetId) {
  const sentence = getCurrentSentence();
  const component = sentence?.components.find((item) => item.id === componentId);
  const target = sentence?.components.find((item) => item.id === targetId);
  if (!sentence || !component || component.role !== "adjective") {
    return;
  }

  if (!target) {
    delete component.modifierTargetId;
    delete component.modifierTargetStart;
    delete component.modifierTargetEnd;
    renderEditView();
    return;
  }

  setModifierTarget(component, target);
  renderEditView();
}

function setModifierTarget(component, target) {
  component.modifierTargetId = target.id;
  component.modifierTargetStart = target.startIndex;
  component.modifierTargetEnd = target.endIndex;
  component.modifierTargetIndexes = getIndexRange(target.startIndex, target.endIndex);
}

function updateModifierTargetWords(componentId, indexes) {
  const sentence = getCurrentSentence();
  const component = sentence?.components.find((item) => item.id === componentId);
  if (!sentence || !component || component.role !== "adjective") {
    return;
  }

  setModifierTargetWords(component, indexes);
  renderEditView();
}

function setModifierTargetWords(component, indexes) {
  const wordCount = getDisplayWords(getCurrentSentence()?.text || "").length;
  const normalizedIndexes = [...new Set(indexes)]
    .filter((index) => Number.isInteger(index) && index >= 0 && index < wordCount)
    .sort((a, b) => a - b);

  if (normalizedIndexes.length === 0) {
    delete component.modifierTargetId;
    delete component.modifierTargetStart;
    delete component.modifierTargetEnd;
    delete component.modifierTargetIndexes;
    return;
  }

  component.modifierTargetIndexes = normalizedIndexes;
  component.modifierTargetStart = normalizedIndexes[0];
  component.modifierTargetEnd = normalizedIndexes[normalizedIndexes.length - 1] + 1;
  delete component.modifierTargetId;
}

function ensureModifierTarget(component) {
  if (component.role !== "adjective" || getModifierTargetIndexes(component).length > 0) {
    return;
  }

  const target = findDefaultModifierTarget(component);
  if (target) {
    setModifierTarget(component, target);
  }
}

function findDefaultModifierTarget(component) {
  const options = getModifierTargetOptions(component);
  if (options.length === 0) {
    return null;
  }

  const componentStart = Number.isFinite(component.startIndex) ? component.startIndex : component.order;
  return options.find((target) => Number.isFinite(target.startIndex) && target.startIndex > componentStart) || options[options.length - 1];
}

function getModifierTargetIndexes(component) {
  // 형용사어는 자기 자신의 단어를 수식 대상으로 삼을 수 없다. 과거 경계가 다를 때 저장된
  // 자기 단어 인덱스가 남아 있으면 화살표/밑줄이 자기 박스 쪽으로 끌려가므로 항상 제외한다.
  const isOwnWord = (index) =>
    Number.isFinite(component.startIndex) &&
    Number.isFinite(component.endIndex) &&
    index >= component.startIndex &&
    index < component.endIndex;

  if (Array.isArray(component.modifierTargetIndexes)) {
    return component.modifierTargetIndexes
      .map((index) => Number(index))
      .filter((index) => Number.isInteger(index) && index >= 0 && !isOwnWord(index))
      .sort((a, b) => a - b);
  }

  if (Number.isFinite(component.modifierTargetStart) && Number.isFinite(component.modifierTargetEnd)) {
    return getIndexRange(component.modifierTargetStart, component.modifierTargetEnd).filter((index) => !isOwnWord(index));
  }

  return [];
}

function getIndexRange(startIndex, endIndex) {
  if (!Number.isFinite(startIndex) || !Number.isFinite(endIndex)) {
    return [];
  }

  const indexes = [];
  for (let index = startIndex; index < endIndex; index += 1) {
    indexes.push(index);
  }
  return indexes;
}

function getVisibleModifierTargetIndexes(visibleMinorComponents) {
  const indexes = new Set();
  visibleMinorComponents
    .filter((component) => component.role === "adjective")
    .forEach((component) => getModifierTargetIndexes(component).forEach((index) => indexes.add(index)));
  return indexes;
}

function renderModifierTargetBrackets(visibleMinorComponents) {
  const stage = document.querySelector(".presentation-stage");
  if (!stage) {
    return;
  }

  stage.querySelectorAll(".modifier-target-bracket").forEach((bracket) => bracket.remove());
  visibleMinorComponents
    .filter((component) => component.role === "adjective")
    .forEach((component) => {
      getContiguousGroups(getModifierTargetIndexes(component)).forEach((indexes) => {
        const bracket = document.createElement("span");
        bracket.className = "modifier-target-bracket";
        bracket.dataset.indexes = indexes.join(",");
        stage.appendChild(bracket);
      });
    });
  updateModifierTargetBrackets();
}

function updateModifierTargetBrackets() {
  if (state.mode !== "present") {
    return;
  }

  const stage = document.querySelector(".presentation-stage");
  const stageRect = stage?.getBoundingClientRect();
  if (!stageRect) {
    return;
  }

  stage.querySelectorAll(".modifier-target-bracket").forEach((bracket) => {
    const indexes = (bracket.dataset.indexes || "")
      .split(",")
      .map((index) => Number(index))
      .filter((index) => Number.isInteger(index));
    const targetWords = getVisibleWordElementsByIndexes(indexes);
    if (targetWords.length === 0) {
      bracket.classList.add("hidden");
      return;
    }

    const left = Math.min(...targetWords.map((word) => word.getBoundingClientRect().left)) - stageRect.left;
    const right = Math.max(...targetWords.map((word) => word.getBoundingClientRect().right)) - stageRect.left;
    const targetBottom = Math.max(...targetWords.map((word) => {
      const minorChip = word.closest(".minor-row .present-chip");
      return minorChip ? minorChip.getBoundingClientRect().bottom + 4 : word.getBoundingClientRect().bottom + 8;
    })) - stageRect.top;
    bracket.classList.remove("hidden");
    bracket.style.left = `${Math.round(left)}px`;
    bracket.style.top = `${Math.round(targetBottom)}px`;
    bracket.style.width = `${Math.round(right - left)}px`;
  });
}

function getVisibleWordElementsByIndexes(indexes) {
  const indexSet = new Set(indexes);
  return [...document.querySelectorAll(".presentation-stage .present-word[data-word-index]")]
    .filter((word) => !word.closest(".is-unrevealed") && indexSet.has(Number(word.dataset.wordIndex)));
}

function getContiguousGroups(indexes) {
  const sortedIndexes = [...new Set(indexes)].sort((a, b) => a - b);
  const groups = [];
  sortedIndexes.forEach((index) => {
    const lastGroup = groups[groups.length - 1];
    if (!lastGroup || lastGroup[lastGroup.length - 1] + 1 !== index) {
      groups.push([index]);
      return;
    }
    lastGroup.push(index);
  });
  return groups;
}

function getModifierTargetComponent(component) {
  const sentence = getCurrentSentence();
  if (!sentence || component.role !== "adjective") {
    return null;
  }

  const byId = sentence.components.find((target) => target.id === component.modifierTargetId);
  if (byId) {
    return byId;
  }

  return sentence.components.find((target) => {
    return target.id !== component.id
      && Number.isFinite(component.modifierTargetStart)
      && Number.isFinite(component.modifierTargetEnd)
      && target.startIndex === component.modifierTargetStart
      && target.endIndex === component.modifierTargetEnd;
  }) || null;
}

function isVisibleModifierTarget(component, visibleMinorComponents) {
  if (component.lane !== "minor") {
    return false;
  }
  const compStart = component.startIndex;
  const compEnd = component.endIndex;
  if (!Number.isFinite(compStart) || !Number.isFinite(compEnd)) {
    return false;
  }

  const modifiedIndexes = new Set();
  visibleMinorComponents.forEach((minor) => {
    if (minor.role === "adjective") {
      getModifierTargetIndexes(minor).forEach((idx) => modifiedIndexes.add(idx));
    }
  });

  for (let idx = compStart; idx < compEnd; idx += 1) {
    if (modifiedIndexes.has(idx)) {
      return true;
    }
  }
  return false;
}

function goToPresentationNext() {
  const minorCount = getCurrentMinorCount();
  if (state.minorRevealCount < minorCount) {
    state.minorRevealCount += 1;
    renderPresentView();
    return;
  }

  if (state.currentSentenceIndex >= state.sentences.length - 1) {
    return;
  }
  goToSentence(state.currentSentenceIndex + 1, 0);
}

function goToPresentationPrev() {
  if (state.minorRevealCount > 0) {
    state.minorRevealCount -= 1;
    renderPresentView();
    return;
  }

  const previousIndex = state.currentSentenceIndex - 1;
  if (previousIndex < 0) {
    return;
  }
  const previousSentence = state.sentences[previousIndex];
  const previousMinorCount = getComponentsByLane(previousSentence, "minor").length;
  goToSentence(previousIndex, previousMinorCount);
}

function goToPresentationSentence(offset) {
  const nextIndex = state.currentSentenceIndex + offset;
  if (nextIndex < 0 || nextIndex >= state.sentences.length) {
    return;
  }
  goToSentence(nextIndex, 0);
}

function goToPresentationFirstSentence() {
  goToSentence(0, 0);
}

// "전체화면" 버튼: 발표 화면을 전체화면으로 들어가거나 빠져나온다.
function togglePresentFullscreen() {
  if (document.fullscreenElement) {
    document.exitFullscreen?.();
    return;
  }
  elements.presentView.requestFullscreen?.().catch(() => { });
}

function togglePassageShareFullscreen() {
  if (document.fullscreenElement) {
    document.exitFullscreen?.();
    return;
  }
  elements.passageShareView.requestFullscreen?.().catch(() => { });
}

function handleFullscreenChange() {
  const fullscreenElement = document.fullscreenElement;
  const isPresentFullscreen = fullscreenElement === elements.presentView;
  const isPassageShareFullscreen = fullscreenElement === elements.passageShareView;
  elements.presentFitButton.textContent = isPresentFullscreen ? "전체화면 종료 (🔍)" : "전체화면 (🔍)";
  elements.passageShareFullscreenButton.textContent = isPassageShareFullscreen ? "전체화면 종료 (F)" : "전체화면 (F)";
  if (isPresentFullscreen || (!fullscreenElement && state.mode === "present")) {
    applySettings();
    schedulePresentationFit();
    scheduleDetailFit();
  }
  if (isPassageShareFullscreen || (!fullscreenElement && state.mode === "passage-share")) {
    schedulePassageShareFit(true);
  }
}

function handlePresentationLastButton() {
  const lastIndex = state.sentences.length - 1;
  if (state.currentSentenceIndex >= lastIndex) {
    // 마지막 문장에서는 "이전 단계" 버튼으로 발표를 끝내고 4단계(수정) 화면으로 돌아간다.
    setMode("edit");
    return;
  }
  goToSentence(lastIndex, 0);
}

function handlePresentationClick(event) {
  if (state.mode !== "present") {
    return;
  }

  const interactiveTarget = event.target.closest("button, input, select, textarea, a, [draggable='true'], .important-present-nav, .element-detail-overlay");
  if (interactiveTarget) {
    return;
  }

  goToPresentationNext();
}

function moveComponent(componentId, targetLane, targetIndex = null) {
  pushHistoryState();
  const sentence = getCurrentSentence();
  const component = sentence?.components.find((item) => item.id === componentId);
  if (!sentence || !component) {
    return;
  }

  component.lane = targetLane;
  clearManualMinorPosition(component);
  if (targetLane === "major" && !MAJOR_ROLES.has(component.role)) {
    component.role = "subject";
  }
  if (targetLane === "minor" && MAJOR_ROLES.has(component.role)) {
    component.role = "adverb";
  }
  if (component.role !== "adjective") {
    delete component.modifierTargetId;
    delete component.modifierTargetStart;
    delete component.modifierTargetEnd;
    delete component.modifierTargetIndexes;
  }

  const laneComponents = getComponentsByLane(sentence, targetLane).filter((item) => item.id !== componentId);
  const nextIndex = targetIndex === null ? laneComponents.length : Math.max(0, Math.min(targetIndex, laneComponents.length));
  laneComponents.splice(nextIndex, 0, component);
  laneComponents.forEach((item, index) => {
    item.order = index + 1;
  });

  reorderLane(sentence, targetLane === "major" ? "minor" : "major");
  renderEditView();
}

function splitSelectedWords(componentId, selectedIndexes) {
  pushHistoryState();
  const sentence = getCurrentSentence();
  const component = sentence?.components.find((item) => item.id === componentId);
  if (!sentence || !component) {
    return;
  }

  const words = getComponentWords(component);
  const selectedSet = new Set(selectedIndexes.filter((index) => index >= 0 && index < words.length));
  if (words.length <= 1 || selectedSet.size === 0) {
    return;
  }

  const replacement = [];
  let currentGroup = null;
  words.forEach((word, index) => {
    const startIndex = Number.isFinite(component.startIndex) ? component.startIndex + index : undefined;
    const selected = selectedSet.has(index);

    if (!currentGroup || currentGroup.selected !== selected) {
      currentGroup = { words: [], startIndex, selected };
      replacement.push(currentGroup);
    }
    currentGroup.words.push(word);
    currentGroup.endIndex = Number.isFinite(startIndex) ? startIndex + 1 : undefined;
  });

  const nextComponents = replacement.map((item) => {
    if (item.id) {
      return item;
    }
    return createDerivedComponent(component, item.words, item.startIndex, item.endIndex);
  });

  const componentIndex = sentence.components.findIndex((item) => item.id === component.id);
  if (componentIndex === -1) {
    return;
  }
  sentence.components.splice(componentIndex, 1, ...nextComponents);
  reorderLane(sentence, component.lane);
  renderEditView();
}

function createDerivedComponent(baseComponent, words, startIndex, endIndex) {
  const derived = {
    ...baseComponent,
    id: getNextComponentId(baseComponent.id),
    text: words.join(" "),
    startIndex,
    endIndex
  };
  clearManualMinorPosition(derived);
  return derived;
}

// 발표 화면에서 드래그로 정해진 수동 위치(점 고정/박스)를 초기화한다.
function clearManualMinorPosition(component) {
  delete component.pinnedAnchor;
  delete component.anchorIndex;
  delete component.boxPercent;
}

function getNextComponentId(baseId) {
  state.componentSerial += 1;
  return `${baseId}-u${state.componentSerial}`;
}

function updateComponentRole(componentId, role) {
  pushHistoryState();
  state.focusedComponentId = componentId;
  const sentence = getCurrentSentence();
  const component = sentence?.components.find((item) => item.id === componentId);
  if (!component) {
    return;
  }

  component.role = role;
  component.lane = ROLE_BY_VALUE[role].lane;
  clearManualMinorPosition(component);
  if (role === "adjective") {
    ensureModifierTarget(component);
  } else {
    delete component.modifierTargetId;
    delete component.modifierTargetStart;
    delete component.modifierTargetEnd;
    delete component.modifierTargetIndexes;
  }
  reorderLane(sentence, "major");
  reorderLane(sentence, "minor");
  renderEditView();
}

function reorderLane(sentence, lane) {
  getComponentsByLane(sentence, lane).forEach((component, index) => {
    component.order = index + 1;
  });
}

function handleDragStart(event) {
  const chip = event.currentTarget;
  state.draggedComponentId = chip.dataset.componentId;
  chip.classList.add("dragging");
  event.dataTransfer.effectAllowed = "move";
  event.dataTransfer.setData("text/plain", state.draggedComponentId);
}

function handleDragEnd(event) {
  event.currentTarget.classList.remove("dragging");
  state.draggedComponentId = null;
  document.querySelectorAll(".edit-lane").forEach((lane) => lane.classList.remove("drag-over"));
}

function handleLaneDragOver(event) {
  event.preventDefault();
  event.currentTarget.classList.add("drag-over");
}

function handleLaneDragLeave(event) {
  event.currentTarget.classList.remove("drag-over");
}

function handleLaneDrop(event) {
  event.preventDefault();
  const lane = event.currentTarget;
  lane.classList.remove("drag-over");
  const componentId = event.dataTransfer.getData("text/plain") || state.draggedComponentId;
  if (!componentId) {
    return;
  }

  const targetLane = lane.dataset.lane;
  // 다른 성분 위에 직접 겹쳐 놓으면 병합한다(README: "겹치게 드래그한 성분 병합").
  // 병합 결과 텍스트는 mergeComponents에서 startIndex 순(문장 순서)으로 합쳐진다.
  // 성분 사이 빈 공간에 놓으면 위치만 이동한다.
  const mergeTargetId = getMergeTargetId(lane, componentId, event.clientX, event.clientY);
  if (mergeTargetId) {
    mergeComponents(componentId, mergeTargetId, targetLane);
    return;
  }
  const targetIndex = getDropIndex(lane, event.clientX, event.clientY);
  moveComponent(componentId, targetLane, targetIndex);
}

function getMergeTargetId(lane, draggedComponentId, clientX, clientY) {
  const targetChip = [...lane.querySelectorAll(".edit-chip:not(.dragging)")].find((chip) => {
    if (chip.dataset.componentId === draggedComponentId) {
      return false;
    }
    const rect = chip.getBoundingClientRect();
    return clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom;
  });
  return targetChip?.dataset.componentId || null;
}

function mergeComponents(sourceId, targetId, targetLane) {
  pushHistoryState();
  const sentence = getCurrentSentence();
  const source = sentence?.components.find((item) => item.id === sourceId);
  const target = sentence?.components.find((item) => item.id === targetId);
  if (!sentence || !source || !target || source.id === target.id) {
    return;
  }

  const ordered = [source, target].sort((a, b) => {
    const aIndex = Number.isFinite(a.startIndex) ? a.startIndex : a.order;
    const bIndex = Number.isFinite(b.startIndex) ? b.startIndex : b.order;
    return aIndex - bIndex;
  });
  const role = targetLane === target.lane ? target.role : ROLE_OPTIONS.find((item) => item.lane === targetLane)?.value || target.role;
  const merged = {
    ...target,
    id: getNextComponentId(`${target.id}-${source.id}`),
    text: ordered.map((item) => item.text).join(" "),
    role,
    lane: targetLane,
    startIndex: Math.min(...ordered.map((item) => Number.isFinite(item.startIndex) ? item.startIndex : Infinity)),
    endIndex: Math.max(...ordered.map((item) => Number.isFinite(item.endIndex) ? item.endIndex : -Infinity))
  };
  if (!Number.isFinite(merged.startIndex)) {
    delete merged.startIndex;
  }
  if (!Number.isFinite(merged.endIndex)) {
    delete merged.endIndex;
  }
  if (merged.role !== "adjective") {
    delete merged.modifierTargetId;
    delete merged.modifierTargetStart;
    delete merged.modifierTargetEnd;
    delete merged.modifierTargetIndexes;
  }
  clearManualMinorPosition(merged);

  const insertIndex = sentence.components.findIndex((item) => item.id === target.id);
  sentence.components = sentence.components.filter((item) => item.id !== source.id && item.id !== target.id);
  sentence.components.splice(Math.max(0, insertIndex), 0, merged);
  reorderLane(sentence, "major");
  reorderLane(sentence, "minor");
  renderEditView();
}

function handlePresentMinorDragStart(event) {
  const chip = event.currentTarget;
  state.draggedComponentId = chip.dataset.componentId;
  chip.classList.add("dragging");
  elements.minorPresentLane.classList.add("present-drop-active");
  event.dataTransfer.effectAllowed = "move";
  event.dataTransfer.setData("text/plain", state.draggedComponentId);
}

function handlePresentMinorDragEnd(event) {
  event.currentTarget.classList.remove("dragging");
  elements.minorPresentLane.classList.remove("present-drop-active");
  state.draggedComponentId = null;
}

function handlePresentMinorDragOver(event) {
  event.preventDefault();
  elements.minorPresentLane.classList.add("present-drop-active");
}

function handlePresentMinorDrop(event) {
  event.preventDefault();
  elements.minorPresentLane.classList.remove("present-drop-active");
  const componentId = event.dataTransfer.getData("text/plain") || state.draggedComponentId;
  if (!componentId) {
    return;
  }
  moveMinorAnchor(componentId, event.clientX);
}

function moveMinorAnchor(componentId, clientX) {
  const sentence = getCurrentSentence();
  const component = sentence?.components.find((item) => item.id === componentId);
  if (!sentence || !component || component.lane !== "minor") {
    return;
  }

  const metrics = getMinorLaneMetrics();
  if (!metrics.width) {
    return;
  }
  const targetPercent = clamp(0, ((clientX - metrics.left) / metrics.width) * 100, 100);
  const edgePercent = (getStageEdgeGuard(metrics) / metrics.width) * 100;

  if (component.role === "adjective") {
    // 형용사어: 화살표는 수식 대상 가운데에 고정하고 박스 위치만 옮긴다.
    component.boxPercent = Math.round(clamp(edgePercent, targetPercent, 100 - edgePercent) * 10) / 10;
    renderPresentView();
    return;
  }

  // 부사어: 동그라미 점을 문장 맨앞/단어 사이/맨뒤 슬롯으로 스냅한다.
  const slots = getMinorSlots();
  if (slots.length === 0) {
    return;
  }
  const nearestSlot = slots.reduce((closest, slot) => {
    return Math.abs(slot.percent - targetPercent) < Math.abs(closest.percent - targetPercent) ? slot : closest;
  }, slots[0]);
  // 원문 단어 인덱스(startIndex/endIndex)는 수식 대상 매칭과 단어 번호 표시에 사용되므로 덮어쓰지 않고 anchorIndex만 저장한다.
  component.anchorIndex = nearestSlot.index;
  // 드래그한 부사어는 선택한 슬롯에 고정(pinned)되어 다른 종요소 자동 배치에 영향받지 않는다.
  component.pinnedAnchor = true;
  renderPresentView();
}

function getDropIndex(lane, clientX, clientY) {
  const chips = [...lane.querySelectorAll(".edit-chip:not(.dragging)")];
  const closest = chips.findIndex((chip) => {
    const rect = chip.getBoundingClientRect();
    const isAboveHalf = clientY < rect.top + rect.height / 2;
    const isBeforeHalf = clientX < rect.left + rect.width / 2;
    return isAboveHalf || (clientY <= rect.bottom && isBeforeHalf);
  });
  return closest === -1 ? chips.length : closest;
}

function applySettings() {
  state.settings.theme = "light";
  elements.app.dataset.theme = "light";
  const width = window.innerWidth;
  const majorBase = clamp(56, width * 0.07, 124);
  const minorBase = clamp(16, width * 0.016, 32);
  elements.app.style.setProperty("--font-major-current", `${Math.round(majorBase)}px`);
  elements.app.style.setProperty("--font-minor-current", `${Math.round(minorBase)}px`);
}

function runPresentationFitStep() {
  fitMajorLine();
  rebuildMinorSlotsFromWords();
  fitMinorRows();
  updateMinorPositions();
  clampMinorBoxes();
  updateModifierTargetBrackets();
  updateMinorConnectorLengths();
}

function schedulePresentationFit() {
  runPresentationFitStep();
  let pass = 0;
  const runPass = () => {
    runPresentationFitStep();
    pass += 1;
    if (pass < 4) {
      requestAnimationFrame(runPass);
    }
  };
  requestAnimationFrame(runPass);
}

function fitMajorLine() {
  if (state.mode !== "present") {
    return;
  }

  const lane = document.querySelector(".presentation-stage");
  if (!lane) {
    return;
  }
  let currentSize = Number.parseFloat(getComputedStyle(elements.app).getPropertyValue("--font-major-current"));
  if (!Number.isFinite(currentSize) || currentSize <= 0) {
    currentSize = 56;
  }
  const laneRect = lane.getBoundingClientRect();
  if (!laneRect.width || !lane.clientWidth) {
    return;
  }

  const sentence = getCurrentSentence();
  const isTitleOrSub = sentence?.components.some(c => c.role === "title" || c.role === "subtitle");
  const hasMinor = sentence?.components.some(c => c.lane === "minor");
  const isPureTitle = isTitleOrSub && !hasMinor;

  if (isPureTitle) {
    const availableWidth = Math.max(220, lane.clientWidth - 100);
    const availableHeight = Math.max(150, lane.clientHeight * 0.75);
    const chipElement = elements.majorPresentLane.querySelector(".present-chip");
    if (!chipElement) {
      return;
    }
    const bounds = chipElement.getBoundingClientRect();
    if (!bounds.width || !bounds.height || !availableWidth || !availableHeight) {
      return;
    }
    const widthRatio = availableWidth / bounds.width;
    const heightRatio = availableHeight / bounds.height;
    const ratio = Math.min(widthRatio, heightRatio);
    if (ratio >= 1) {
      return;
    }
    const nextSize = Math.max(12, Math.floor(currentSize * Math.max(0.1, ratio) * 0.95));
    elements.app.style.setProperty("--font-major-current", `${nextSize}px`);
    return;
  }

  const getMajorTargets = () => {
    const chips = elements.majorPresentLane.querySelectorAll(".present-chip");
    const words = elements.majorPresentLane.querySelectorAll(".present-word");
    return chips.length > 0 ? [...chips, ...words] : [...words];
  };

  const computeStageBounds = (fontSize) => {
    const stageRect = lane.getBoundingClientRect();
    const slotRect = getMinorLaneMetrics();
    const boxGuardPx = clamp(16, (slotRect.width || stageRect.width) * 0.02, 56);
    const dotClearance = Math.round(clamp(20, 14 + fontSize * 0.32, 160));
    const safeLeft = slotRect.width
      ? Math.max(stageRect.left + 20, slotRect.left + boxGuardPx + 14 + dotClearance)
      : stageRect.left + 32;
    const safeRight = slotRect.width
      ? Math.min(stageRect.right - 20, slotRect.right - boxGuardPx - 14 - dotClearance)
      : stageRect.right - 32;
    const maxSafeWidth = Math.max(220, safeRight - safeLeft);

    const baseEdgeGuard = getStageEdgeGuard(stageRect);
    const scaledEdgeGuard = fontSize < 48
      ? Math.min(baseEdgeGuard, Math.max(24, fontSize * 1.4))
      : baseEdgeGuard;
    const majorEdgeGap = clamp(28, fontSize * 1.45, 320);
    const anchorReserve = Math.max(majorEdgeGap, dotClearance) * 2;
    const edgeReserve = scaledEdgeGuard * 2 + anchorReserve;
    const availableWidth = Math.min(maxSafeWidth, Math.max(220, lane.clientWidth - edgeReserve));
    return { safeLeft, safeRight, availableWidth };
  };

  const targets = getMajorTargets();
  let bounds = getRenderedBounds(targets);
  if (!bounds || !bounds.width) {
    return;
  }

  const minFontSize = 8;
  let guard = 0;

  while (guard < 45 && currentSize > minFontSize) {
    const { safeLeft, safeRight, availableWidth } = computeStageBounds(currentSize);
    const overflowsWidth = bounds.width > availableWidth + 0.5;
    const clipsLeft = bounds.left < safeLeft - 0.5;
    const clipsRight = bounds.right > safeRight + 0.5;

    if (!overflowsWidth && !clipsLeft && !clipsRight) {
      break;
    }

    const ratio = availableWidth / Math.max(bounds.width, 1);
    let nextSize;
    if (ratio < 0.92) {
      const drop = Math.max(1, Math.floor(currentSize * (1 - ratio) * 0.8));
      nextSize = Math.max(minFontSize, currentSize - drop);
    } else {
      nextSize = Math.max(minFontSize, currentSize - 1);
    }

    currentSize = nextSize;
    elements.app.style.setProperty("--font-major-current", `${currentSize}px`);
    bounds = getRenderedBounds(targets);
    if (!bounds || !bounds.width) {
      break;
    }
    guard += 1;
  }
}

function getRenderedBounds(nodeList) {
  const rects = [...nodeList].map((element) => element.getBoundingClientRect());
  if (rects.length === 0) {
    return null;
  }

  const left = Math.min(...rects.map((rect) => rect.left));
  const right = Math.max(...rects.map((rect) => rect.right));
  return { left, right, width: right - left };
}

function fitMinorRows() {
  if (state.mode !== "present") {
    return;
  }

  const chips = [...elements.minorPresentLane.querySelectorAll(".present-chip")];
  if (chips.length === 0) {
    return;
  }

  const laneRect = getMinorLaneMetrics();
  const edgeGuard = getStageEdgeGuard(laneRect);
  const availableWidth = Math.max(220, laneRect.width - edgeGuard * 2);
  const widestWidth = Math.max(...chips.map((chip) => chip.getBoundingClientRect().width));
  if (widestWidth <= availableWidth) {
    return;
  }

  const currentSize = Number.parseFloat(getComputedStyle(elements.app).getPropertyValue("--font-minor-current"));
  const ratio = availableWidth / widestWidth;
  const nextSize = Math.max(8, Math.floor(currentSize * ratio * 0.9));
  elements.app.style.setProperty("--font-minor-current", `${nextSize}px`);
}

function clampSingleMinorBox(chip, laneRect) {
  if (!chip || !laneRect?.width) {
    return;
  }

  const anchorPercent = Number.parseFloat(chip.style.getPropertyValue("--anchor-percent")) || 50;
  const desiredBox = Number.parseFloat(chip.style.getPropertyValue("--box-percent"));
  const targetBox = Number.isFinite(desiredBox) ? desiredBox : anchorPercent;
  const chipRect = chip.getBoundingClientRect();
  if (!chipRect.width) {
    return;
  }

  // 박스가 가장자리(문장 맨앞/맨뒤 슬롯)까지 충분히 붙을 수 있도록 여백을 작게 잡는다.
  const boxGuard = clamp(16, laneRect.width * 0.02, 56);
  const halfPercent = ((chipRect.width / 2 + boxGuard) / laneRect.width) * 100;
  const halfWidthPercent = ((chipRect.width / 2) / laneRect.width) * 100;

  // 박스가 화면 영역 내에 위치하되, 앵커(점/화살표)가 박스의 가로 폭 영역(0% ~ 100%)을 벗어나지 않도록 제한
  let minBox = Math.max(halfPercent, anchorPercent - halfWidthPercent);
  let maxBox = Math.min(100 - halfPercent, anchorPercent + halfWidthPercent);
  if (minBox > maxBox) {
    minBox = halfPercent;
    maxBox = 100 - halfPercent;
  }

  const boxPercent = halfPercent >= 50 ? 50 : clamp(minBox, targetBox, maxBox);
  const roundedBoxPercent = Math.round(boxPercent * 10) / 10;
  chip.style.setProperty("--box-percent", `${roundedBoxPercent}%`);
  const anchorX = (anchorPercent / 100) * laneRect.width;
  const boxCenterX = (roundedBoxPercent / 100) * laneRect.width;

  // ::before/::after의 left % 기준(padding box)에 맞춰 좌우 테두리 폭을 제외한 내부 폭으로 수직선 위치를 계산한다.
  const chipStyle = getComputedStyle(chip);
  const borderX = (Number.parseFloat(chipStyle.borderLeftWidth) || 0) + (Number.parseFloat(chipStyle.borderRightWidth) || 0);
  const innerWidth = Math.max(1, chipRect.width - borderX);
  // 수직선이 항상 박스 내에 안착할 수 있도록 0% ~ 100% 범위로 clamp
  const rawConnector = 50 + ((anchorX - boxCenterX) / innerWidth) * 100;
  const connectorPercent = clamp(0, rawConnector, 100);
  chip.style.setProperty("--connector-x", `${Math.round(connectorPercent * 10) / 10}%`);
}

function clampMinorBoxes() {
  if (state.mode !== "present") {
    return;
  }

  const laneRect = getMinorLaneMetrics();
  if (!laneRect.width) {
    return;
  }

  elements.minorPresentLane.querySelectorAll(".present-chip").forEach((chip) => {
    clampSingleMinorBox(chip, laneRect);
  });
}

function updateMinorConnectorLengths() {
  if (state.mode !== "present") {
    return;
  }

  const stageRect = document.querySelector(".presentation-stage")?.getBoundingClientRect();
  const majorRect = elements.majorPresentLane.getBoundingClientRect();
  if (!stageRect || !majorRect.height) {
    return;
  }

  const dotY = majorRect.top + majorRect.height * 0.85 - stageRect.top;
  elements.minorPresentLane.querySelectorAll(".present-chip").forEach((chip) => {
    const chipRect = chip.getBoundingClientRect();
    const chipTop = chipRect.top - stageRect.top;
    const component = getCurrentSentence()?.components.find((item) => item.id === chip.dataset.componentId);
    const targetBottomY = component?.role === "adjective"
      ? getModifierTargetBottomY(component, stageRect) ?? dotY
      : dotY;

    // CSS custom properties 설정
    const minConnector = component?.role === "adjective" ? 17 : 9;
    chip.style.setProperty("--connector-length", `${Math.max(minConnector, Math.round(chipTop - targetBottomY))}px`);
    chip.style.setProperty("--connector-top", "-4px");
  });
}

function getModifierTargetBottomY(component, stageRect) {
  const indexes = getModifierTargetIndexes(component);
  if (indexes.length === 0) {
    return null;
  }

  const targetWords = getVisibleWordElementsByIndexes(indexes);
  if (targetWords.length === 0) {
    return null;
  }

  const indexSet = new Set(indexes);
  const brackets = [...document.querySelectorAll(".modifier-target-bracket")];
  const matchingBrackets = brackets.filter((bracket) => {
    const bIndexes = (bracket.dataset.indexes || "").split(",").map(Number);
    return bIndexes.length > 0 && bIndexes.every((idx) => indexSet.has(idx));
  });

  if (matchingBrackets.length > 0) {
    const bottoms = matchingBrackets.map((b) => b.getBoundingClientRect().bottom);
    return Math.max(...bottoms) - stageRect.top;
  }

  const bottom = Math.max(...targetWords.map((word) => word.getBoundingClientRect().bottom));
  return bottom - stageRect.top + 26; // 8px (bracket top offset) + ~18px (average bracket height)
}

function spreadAdverbAnchors(list, metrics) {
  const result = new Map();
  if (list.length === 0) {
    return result;
  }

  const width = metrics.width || 1200;
  const boxGuardPx = clamp(16, width * 0.02, 56);
  const stageMinPercent = ((boxGuardPx + 14) / width) * 100;
  const stageMaxPercent = 100 - stageMinPercent;
  const idealStepPercent = clamp(2.4, (38 / width) * 100, 4.5);
  const minStepPercent = clamp(1.4, (22 / width) * 100, 2.8);

  const groups = new Map();
  list.forEach((item) => {
    const key = Number.isFinite(item.slot?.index)
      ? `slot-${item.slot.index}`
      : `pct-${Math.round(item.percent * 10) / 10}`;
    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key).push(item);
  });

  groups.forEach((items) => {
    // 4단계(수정 화면)에서의 부사구 순서(component.order)를 기준으로 좌->우 정렬
    const ordered = items.slice().sort((a, b) => (a.order || 0) - (b.order || 0));
    const count = ordered.length;
    const baseSlot = ordered[0].slot;
    const slotCenter = ordered[0].percent;

    if (count === 1) {
      result.set(ordered[0].component.id, Math.round(clamp(stageMinPercent, slotCenter, stageMaxPercent) * 10) / 10);
      return;
    }

    const minP = Number.isFinite(baseSlot?.minPercent) ? Math.max(stageMinPercent, baseSlot.minPercent) : stageMinPercent;
    const maxP = Number.isFinite(baseSlot?.maxPercent) ? Math.min(stageMaxPercent, baseSlot.maxPercent) : stageMaxPercent;
    const availSpan = Math.max(0, maxP - minP);

    let step = idealStepPercent;
    if (availSpan > 0 && (count - 1) * step > availSpan) {
      step = Math.max(minStepPercent, availSpan / (count - 1));
    }

    const totalSpan = (count - 1) * step;
    let startPercent = slotCenter - totalSpan / 2;

    if (startPercent + totalSpan > maxP) {
      startPercent = maxP - totalSpan;
    }
    if (startPercent < minP) {
      startPercent = minP;
    }
    // 만약 minP 인근에서도 전체 폭이 stageMaxPercent를 넘으면 무대 안쪽으로 재보정
    if (startPercent + totalSpan > stageMaxPercent) {
      startPercent = Math.max(stageMinPercent, stageMaxPercent - totalSpan);
    }

    ordered.forEach((item, index) => {
      const rawPercent = startPercent + index * step;
      const clampedPercent = clamp(stageMinPercent, rawPercent, stageMaxPercent);
      result.set(item.component.id, Math.round(clampedPercent * 10) / 10);
    });
  });

  return result;
}

function updateMinorPositions() {
  const sentence = getCurrentSentence();
  if (!sentence) {
    return;
  }

  const components = getPresentMinorComponents(sentence);
  const metrics = getMinorLaneMetrics();
  const edgePercent = metrics.width ? (getStageEdgeGuard(metrics) / metrics.width) * 100 : 6;
  const anchorById = new Map();
  const boxById = new Map();
  const adverbItems = [];
  const adjectiveComponents = [];

  components.forEach((component) => {
    if (component.role === "adjective") {
      adjectiveComponents.push(component);
      if (Number.isFinite(component.boxPercent)) {
        boxById.set(component.id, clamp(edgePercent, component.boxPercent, 100 - edgePercent));
      }
      return;
    }
    const slot = getClosestSlot(getAdverbAnchorIndex(component));
    adverbItems.push({
      component,
      order: component.order,
      slot,
      percent: slot.percent
    });
  });

  spreadAdverbAnchors(adverbItems, metrics).forEach((percent, id) => {
    anchorById.set(id, percent);
  });

  const chips = [...elements.minorPresentLane.querySelectorAll(".present-chip")];
  // 부사어 위치를 먼저 DOM에 반영하고 즉시 clamp해야 부사어 내부 단어를 수식하는 형용사어가 화면 안으로 보정된 최신 좌표로 화살표 중앙을 계산할 수 있다.
  chips.forEach((chip) => {
    const id = chip.dataset.componentId;
    if (!anchorById.has(id)) {
      return;
    }
    const anchor = anchorById.get(id);
    if (Number.isFinite(anchor)) {
      chip.style.setProperty("--anchor-percent", `${anchor}%`);
      const box = boxById.has(id) ? boxById.get(id) : anchor;
      chip.style.setProperty("--box-percent", `${box}%`);
      clampSingleMinorBox(chip, metrics);
    }
  });

  const chipById = new Map(chips.map((chip) => [chip.dataset.componentId, chip]));
  const positionAdjectives = () => {
    adjectiveComponents.forEach((component) => {
      const chip = chipById.get(component.id);
      if (!chip) {
        return;
      }
      // 형용사어: 화살표는 항상 수식 대상 정중앙. 박스만 드래그로 옮길 수 있다.
      const anchor = getModifierTargetCenterPercent(component);
      if (Number.isFinite(anchor)) {
        chip.style.setProperty("--anchor-percent", `${anchor}%`);
        const box = boxById.has(component.id) ? boxById.get(component.id) : anchor;
        chip.style.setProperty("--box-percent", `${box}%`);
        clampSingleMinorBox(chip, metrics);
      }
    });
  };

  positionAdjectives();
  if (adjectiveComponents.length > 1) {
    // pinOrder 등으로 뒤쪽 형용사어를 앞쪽 형용사어가 수식하는 역순 체인도 1회 패스 안에 안정화한다.
    positionAdjectives();
  }
}

function hasPassageEntryContent(entry) {
  if (!entry) return false;
  if (Array.isArray(entry.sentences) && entry.sentences.length > 0) return true;
  if (String(entry.passageText || "").trim().length > 0) return true;
  if (String(entry.passageTitle || "").trim().length > 0) return true;
  if (String(entry.koreanTopic || "").trim().length > 0) return true;
  if (
    Array.isArray(entry.vocabularyItems) &&
    entry.vocabularyItems.some(
      (item) =>
        item &&
        (String(item.term || "").trim() ||
          String(item.location || "").trim() ||
          String(item.meaning || "").trim() ||
          String(item.insights || "").trim() ||
          item.imageData)
    )
  ) {
    return true;
  }
  return false;
}

function applyPendingEdits() {
  if (elements.passageTitleInput && state.mode === "input") {
    state.passageTitle = elements.passageTitleInput.value.trim();
  }
  if (elements.koreanTopicInput && state.mode === "analysis") {
    state.koreanTopic = elements.koreanTopicInput.value;
  }

  if (state.mode === "edit") {
    const sentence = getCurrentSentence();
    if (sentence && elements.sentenceTextEditor) {
      const newText = elements.sentenceTextEditor.value.trim();
      if (newText && newText !== sentence.text) {
        sentence.text = newText;
        sentence.wordCount = getPlainWords(newText).length;
        sentence.components = analyzeSentence(newText, state.currentSentenceIndex);
        sentence.connectiveIndexes = [];
        sentence.connectiveColors = {};
        reindexSentences();
        render();
      }
    }
  }

  const inputVal = elements.passageInput ? elements.passageInput.value.trim() : "";
  if (state.mode === "input") {
    const isUnchanged = isPassageInputUnchanged(inputVal);
    if (inputVal && (!state.hasLoadedAnalysis || state.sentences.length === 0) && !isUnchanged) {
      preparePresentation();
    } else if (!inputVal) {
      state.passageText = "";
      state.sentences = [];
    }
  } else if (inputVal && state.sentences.length === 0) {
    preparePresentation();
  }

  syncActivePassageToProject();
}

function isEdgeBrowser() {
  if (Array.isArray(navigator.userAgentData?.brands)) {
    if (navigator.userAgentData.brands.some((b) => /Microsoft Edge/i.test(b.brand))) {
      return true;
    }
  }
  return /\bEdg\//i.test(navigator.userAgent || "");
}

let localServerPingPromise = null;
let lastFocusServerSyncAt = 0;
let externalFileDragDepth = 0;

function isLocalServerHost() {
  return (
    window.location.protocol === "http:" &&
    (window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost")
  );
}

function hasLocalServerCapability(capability) {
  return Array.isArray(state.localServerCapabilities) && state.localServerCapabilities.includes(capability);
}

function isDirectFileBlocked() {
  return window.location.protocol === "file:" && !shouldUseNativeSaveFilePicker();
}

function hasAnyBoardContent() {
  if (state.passages.some((entry) => hasPassageEntryContent(entry))) {
    return true;
  }
  return Boolean(elements.passageInput?.value?.trim());
}

function updateDirectFileNoticeBanner() {
  const banner = elements.directFileNoticeBanner;
  const textEl = elements.directFileNoticeText;
  const dismissBtn = elements.dismissDirectFileNoticeButton;
  const saveBlocked = isDirectFileBlocked();

  const saveButtons = [elements.headerSaveTxtButton, elements.headerSaveAsTxtButton].filter(Boolean);
  saveButtons.forEach((btn) => {
    btn.classList.toggle("is-save-blocked", saveBlocked);
    if (saveBlocked) {
      btn.title = "index.html 직접 실행(file://)에서는 저장이 차단됩니다. [영어시각화보드_실행.bat]으로 실행해 주세요.";
    } else {
      btn.removeAttribute("title");
    }
  });

  if (!banner || !textEl) return;

  if (isLocalServerHost() || window.location.protocol !== "file:") {
    banner.classList.add("hidden");
    banner.classList.remove("is-blocked", "is-info");
    return;
  }

  if (saveBlocked) {
    banner.classList.remove("hidden", "is-info");
    banner.classList.add("is-blocked");
    textEl.textContent =
      "⚠️ index.html을 직접 열었습니다(file://). Chrome에서는 직접 저장·덮어쓰기가 차단됩니다. 폴더의 [영어시각화보드_실행.bat]을 더블클릭해 실행해 주세요.";
    if (dismissBtn) {
      dismissBtn.classList.add("hidden");
    }
    return;
  }

  if (state.directFileNoticeDismissed) {
    banner.classList.add("hidden");
    return;
  }

  banner.classList.remove("hidden", "is-blocked");
  banner.classList.add("is-info");
  textEl.textContent =
    "ℹ️ index.html을 직접 열었습니다(file://). Edge에서는 저장이 가능하지만, [영어시각화보드_실행.bat]으로 실행하면 권한 팝업 없이 더 안정적으로 덮어쓸 수 있습니다.";
  if (dismissBtn) {
    dismissBtn.classList.remove("hidden");
  }
}

function showDirectFileSaveBlockedAlert() {
  updateDirectFileNoticeBanner();
  showSaveFeedback("⛔ index.html 직접 실행(file://)에서는 저장이 차단됩니다. [영어시각화보드_실행.bat]으로 실행해 주세요.");
  alert(
    "현재 index.html 파일을 직접 열어(file://) 파일 덮어쓰기 및 폴더 지정 저장이 차단되어 있습니다.\n\n" +
    "다운로드 폴더에 중복 파일이 쌓이지 않도록 브라우저 임시 다운로드 저장도 차단했습니다.\n\n" +
    "폴더의 [영어시각화보드_실행.bat] 파일을 더블클릭해 실행해 주세요. (현재 화면 작업 내용이 있다면 복사해 둔 뒤 .bat 실행 창에서 이어서 작업해 주세요.)"
  );
}

async function pingLocalServerOnce(timeoutMs = 1200) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch("/__whiteboard_ping", {
      signal: controller.signal,
      cache: "no-store"
    });
    if (!response.ok) return null;
    return await response.json();
  } catch (_err) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function ensureLocalServerApi({ forceRefresh = false } = {}) {
  if (!isLocalServerHost()) {
    state.localServerApiReady = false;
    state.localServerVersion = 0;
    state.localServerCapabilities = [];
    updateFileNameDisplay();
    updateDirectFileNoticeBanner();
    return false;
  }
  if (!forceRefresh && state.localServerApiReady) {
    return true;
  }
  if (!forceRefresh && localServerPingPromise) {
    return await localServerPingPromise;
  }

  const runProbe = async () => {
    const attempts = [1200, 1800];
    for (let idx = 0; idx < attempts.length; idx += 1) {
      const data = await pingLocalServerOnce(attempts[idx]);
      if (data?.app === "english-visualization-board") {
        const version = Number(data?.version) || 0;
        const capabilities = Array.isArray(data?.capabilities) ? data.capabilities : [];
        const supported = Boolean(version >= 3 && capabilities.includes("native-win-dialog"));
        state.localServerApiReady = supported;
        state.localServerVersion = version;
        state.localServerCapabilities = capabilities;
        updateFileNameDisplay();
        updateDirectFileNoticeBanner();
        return supported;
      }
      if (idx < attempts.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
    }
    state.localServerApiReady = false;
    state.localServerVersion = 0;
    state.localServerCapabilities = [];
    updateFileNameDisplay();
    return false;
  };

  const promise = runProbe().finally(() => {
    if (localServerPingPromise === promise) {
      localServerPingPromise = null;
    }
  });
  localServerPingPromise = promise;
  return await promise;
}

async function callLocalServerApi(endpoint, payload = {}, { retryOnNetworkError = true } = {}) {
  const doPost = async () => {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Whiteboard-Local": "1"
      },
      body: JSON.stringify(payload)
    });
    const rawText = await response.text();
    try {
      return rawText ? JSON.parse(rawText) : {};
    } catch (_parseErr) {
      return {
        ok: false,
        error: `로컬 서버 응답 형식이 올바르지 않습니다 (HTTP ${response.status}).`
      };
    }
  };

  try {
    return await doPost();
  } catch (err) {
    const isNetworkErr = err instanceof TypeError || err?.name === "TypeError";
    if (!isNetworkErr) {
      throw err;
    }
    state.localServerApiReady = false;
    if (retryOnNetworkError) {
      await new Promise((resolve) => setTimeout(resolve, 350));
      const recovered = await ensureLocalServerApi({ forceRefresh: true });
      if (recovered) {
        try {
          return await doPost();
        } catch (retryErr) {
          if (!(retryErr instanceof TypeError || retryErr?.name === "TypeError")) {
            throw retryErr;
          }
          state.localServerApiReady = false;
        }
      }
    }
    throw new Error(
      "로컬 실행기 서버와 연결이 끊어졌습니다. 폴더의 [영어시각화보드_실행.bat]을 다시 더블클릭해 실행한 뒤 다시 시도해 주세요. (현재 화면의 작업 내용은 유지됩니다.)"
    );
  }
}

async function focusOpenLocalDialogIfBusy() {
  if (!isLocalServerHost() || !hasLocalServerCapability("dialog-focus-control")) {
    return false;
  }
  try {
    const res = await callLocalServerApi("/__whiteboard_api/focus-dialog", {}, {
      retryOnNetworkError: false
    });
    return Boolean(res?.focused);
  } catch (_err) {
    return false;
  }
}

function shouldUseNativeSaveFilePicker() {
  if (typeof window.showSaveFilePicker !== "function") {
    return false;
  }
  // Chrome에서 로컬 파일(file://)로 직접 열었을 때는 Chrome 보안 정책상
  // showSaveFilePicker가 항상 기본 폴더만 열고 '저장' 클릭 시 AbortError로 거부된다.
  // (Edge의 file:// 환경 및 Chrome의 http://localhost · https:// 환경에서는 정상 작동)
  if (window.location.protocol === "file:" && !isEdgeBrowser()) {
    return false;
  }
  return true;
}

function shouldUseNativeOpenFilePicker() {
  if (typeof window.showOpenFilePicker !== "function") {
    return false;
  }
  if (state.preferInputFileImport) {
    return false;
  }
  if (window.location.protocol === "file:" && !isEdgeBrowser()) {
    return false;
  }
  return true;
}

async function runSingleSavePickerAttempt(options) {
  let didWindowBlur = false;
  const onWindowBlur = () => {
    didWindowBlur = true;
  };
  window.addEventListener("blur", onWindowBlur, { once: true });
  const startedAt = performance.now();
  try {
    const handle = await window.showSaveFilePicker(options);
    return { handle, cancelled: false };
  } catch (error) {
    const elapsedMs = performance.now() - startedAt;
    const dialogLikelyOpened = didWindowBlur || elapsedMs >= 300;
    if (dialogLikelyOpened) {
      if (isAbortError(error)) {
        return { handle: null, cancelled: true };
      }
      return { handle: null, cancelled: false, postDialogError: error };
    }
    throw error;
  } finally {
    window.removeEventListener("blur", onWindowBlur);
  }
}

async function openSaveFilePickerWithFallback(pickerOptions) {
  try {
    return await runSingleSavePickerAttempt(pickerOptions);
  } catch (error) {
    if (pickerOptions.startIn) {
      if (pickerOptions.startIn === state.currentFileHandle) {
        state.currentFileHandle = null;
      }
      if (pickerOptions.startIn === state.recentPickerHandle) {
        void clearRecentPickerHandle();
      }
    }
    if (pickerOptions.startIn || pickerOptions.id) {
      try {
        console.warn("저장 창 옵션으로 실행 실패, 클린 옵션으로 재시도합니다.", error);
        const cleanOptions = {
          suggestedName: pickerOptions.suggestedName,
          types: pickerOptions.types
        };
        return await runSingleSavePickerAttempt(cleanOptions);
      } catch (retryError) {
        if (retryError?.name === "SecurityError" && pickerOptions.startIn) {
          return { handle: null, cancelled: false, needsRetryClick: true };
        }
        console.warn("클린 옵션 저장 창 실행 실패:", retryError);
        return { handle: null, cancelled: false, error: retryError };
      }
    }
    console.warn("저장 창 실행 실패:", error);
    return { handle: null, cancelled: false, error };
  }
}

function isAbortError(error) {
  return error?.name === "AbortError" || error?.name === "Abort";
}

async function openFilePickerWithFallback(pickerOptions) {
  try {
    return await window.showOpenFilePicker(pickerOptions);
  } catch (error) {
    if (isAbortError(error)) {
      throw error;
    }
    if (pickerOptions.startIn) {
      console.warn("startIn 핸들로 열기 창 실행 실패, 기본 경로로 재시도합니다.", error);
      // startIn 후보가 유효하지 않으면 다음 호출에서도 쓰지 않도록 정리한다.
      if (pickerOptions.startIn === state.currentFileHandle) {
        state.currentFileHandle = null;
      }
      if (pickerOptions.startIn === state.recentPickerHandle) {
        void clearRecentPickerHandle();
      }
      const retryOptions = { ...pickerOptions };
      delete retryOptions.startIn;
      return await window.showOpenFilePicker(retryOptions);
    }
    throw error;
  }
}

async function readTextFromFileHandle(fileHandle) {
  const file = await fileHandle.getFile();
  let resultText = "";
  if (typeof file.text === "function") {
    resultText = await file.text();
  } else {
    resultText = await readBlobAsText(file);
  }

  // OneDrive 등 클라우드 전용(online-only) 파일이 Chrome에서 0바이트로 읽히는 경우
  if (!resultText && file.size === 0) {
    throw new Error(
      "파일 내용이 비어 있습니다. OneDrive 등 클라우드 전용 파일이면 먼저 로컬로 동기화한 뒤 다시 시도하거나, 'TXT 불러오기'를 다시 눌러 기본 파일 선택 창을 사용해 주세요."
    );
  }

  return resultText;
}

function readBlobAsText(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("파일을 읽는 중 오류가 발생했습니다."));
    reader.readAsText(blob, "utf-8");
  });
}

function openAnalysisFileInputFallback() {
  state.currentFileHandle = null;
  if (!elements.analysisFileInput) {
    alert("파일 선택 구성을 찾을 수 없습니다.");
    return;
  }
  elements.analysisFileInput.value = "";
  elements.analysisFileInput.click();
}

function armInputFileImportFallback(message) {
  state.preferInputFileImport = true;
  if (elements.inputMessage) {
    elements.inputMessage.style.color = "var(--color-primary)";
    elements.inputMessage.textContent = message;
  }
}

function normalizeTxtFileName(rawName, fallbackName) {
  const fallback = fallbackName || getAnalysisFileName();
  let cleaned = String(rawName || "")
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1f]+/g, "-")
    .replace(/[. ]+$/g, "");
  if (!cleaned || cleaned.toLowerCase() === ".txt") {
    cleaned = fallback;
  }
  if (!/\.txt$/i.test(cleaned)) {
    cleaned = `${cleaned}.txt`;
  }
  return cleaned;
}

function showSaveCompletionMessages(saveMsg) {
  if (elements.inputMessage) {
    elements.inputMessage.style.color = "var(--color-primary)";
    elements.inputMessage.textContent = saveMsg;
  }
  if (elements.editMessage) {
    elements.editMessage.style.color = "var(--color-primary)";
    elements.editMessage.textContent = saveMsg;
  }
  showSaveFeedback(saveMsg);
  setTimeout(() => {
    if (elements.inputMessage && elements.inputMessage.textContent === saveMsg) {
      elements.inputMessage.textContent = "";
      elements.inputMessage.style.color = "";
    }
    if (elements.editMessage && elements.editMessage.textContent === saveMsg) {
      elements.editMessage.textContent = "";
      elements.editMessage.style.color = "";
    }
  }, 3000);
}

async function ensureReadWritePermission(fileHandle) {
  if (!fileHandle) return false;
  if (typeof fileHandle.queryPermission === "function") {
    const current = await fileHandle.queryPermission({ mode: "readwrite" });
    if (current === "granted") {
      return true;
    }
  }
  if (typeof fileHandle.requestPermission === "function") {
    const requested = await fileHandle.requestPermission({ mode: "readwrite" });
    return requested === "granted";
  }
  return true;
}

async function writeTextToFileHandleWithRetry(fileHandle, content) {
  const granted = await ensureReadWritePermission(fileHandle);
  if (!granted) {
    throw new Error("파일 쓰기 권한이 허용되지 않았습니다.");
  }

  const payloadData = typeof TextEncoder !== "undefined"
    ? new TextEncoder().encode(content)
    : content;

  const retryDelaysMs = [150, 350, 650, 1000];
  let lastError = null;

  for (let attempt = 0; attempt <= retryDelaysMs.length; attempt += 1) {
    let writable = null;
    try {
      writable = await fileHandle.createWritable({ keepExistingData: false });
      await writable.write(payloadData);
      await writable.close();
      return;
    } catch (error) {
      lastError = error;
      if (writable && typeof writable.abort === "function") {
        try {
          await writable.abort();
        } catch (_abortErr) {
          // ignore abort cleanup error
        }
      }
      if (attempt < retryDelaysMs.length) {
        console.warn(
          `파일 쓰기 시도 ${attempt + 1} 실패 (동기화/잠금 가능성), ${retryDelaysMs[attempt]}ms 후 재시도합니다.`,
          error
        );
        await new Promise((resolve) => setTimeout(resolve, retryDelaysMs[attempt]));
      }
    }
  }

  throw lastError || new Error("파일 저장에 실패했습니다.");
}

function handleHeaderSaveClick(event, saveAs = false) {
  event.preventDefault();

  if (isDirectFileBlocked()) {
    showDirectFileSaveBlockedAlert();
    return;
  }

  applyPendingEdits();
  syncActivePassageToProject();

  const hasAnyContent = state.passages.some((entry) => hasPassageEntryContent(entry));
  if (!hasAnyContent) {
    alert("저장할 분석 결과가 없습니다.");
    return;
  }

  void saveAnalysisTxt(saveAs);
}

async function saveAnalysisTxt(saveAs = false) {
  if (isDirectFileBlocked()) {
    showDirectFileSaveBlockedAlert();
    return;
  }

  applyPendingEdits();
  syncActivePassageToProject();

  const hasAnyContent = state.passages.some((entry) => hasPassageEntryContent(entry));
  if (!hasAnyContent) {
    alert("저장할 분석 결과가 없습니다.");
    return;
  }

  if (state.fileIoInFlight) {
    if (state.fileIoInFlight === "open" || state.fileIoInFlight === "save-as") {
      void focusOpenLocalDialogIfBusy();
      showSaveFeedback("⚠️ 이미 파일 탐색기 창이 열려 있습니다. 열려 있는 창을 먼저 완료하거나 닫아 주세요.");
    } else {
      showSaveFeedback("⏳ 이전 파일 작업을 처리하는 중입니다…");
    }
    return;
  }

  state.fileIoInFlight = "save-pending";
  try {
    const isLocalServerReady = await ensureLocalServerApi();
    if (!isLocalServerReady && isLocalServerHost()) {
      alert(
        "⚠️ 로컬 실행기 서버와 연결되지 않았거나 업데이트가 필요합니다. 폴더의 [영어시각화보드_실행.bat]을 다시 더블클릭해 실행해 주세요. (현재 화면의 작업 내용은 유지됩니다.)"
      );
      return;
    }

    // 로컬 실행기(launch-board.js) 환경: Chrome 보안 정책과 무관하게 Windows 탐색기 저장 + 직접 파일 쓰기 실행
    if (isLocalServerReady) {
      const saveSummary = getCurrentAnalysisSaveSummary();
      const content = buildAnalysisText();

      if (!saveAs && state.currentServerFilePath) {
        state.fileIoInFlight = "save-current";
        try {
          const res = await callLocalServerApi("/__whiteboard_api/save-current", {
            filePath: state.currentServerFilePath,
            content
          });
          if (res?.ok) {
            const savedFileName = res.fileName || state.currentFileName || getAnalysisFileName();
            state.currentFileName = savedFileName;
            state.currentFileHandle = null;
            updateFileNameDisplay();
            saveCacheSafely(`sentence_board_file_cache_${savedFileName}`, content);
            showSaveCompletionMessages(`💾 ${savedFileName}에 전체 분석 정보를 덮어써 저장했습니다. (${saveSummary})`);
            return;
          }
          if (res && !res.ok && !res.needsSaveAs) {
            alert(`⚠️ 파일 저장 실패: ${res.error || "알 수 없는 오류"}`);
            return;
          }
          if (res?.needsSaveAs) {
            showSaveFeedback("⚠️ 파일 경로를 다시 확인해야 하여 저장 위치 선택 창을 엽니다.");
          }
        } catch (err) {
          alert(`⚠️ 파일 저장 중 오류가 발생했습니다: ${err?.message || err}`);
          return;
        }
      } else if (!saveAs && state.currentFileHandle) {
        state.fileIoInFlight = "save-current";
        try {
          await writeTextToFileHandleWithRetry(state.currentFileHandle, content);
          void rememberRecentPickerHandle(state.currentFileHandle);
          const savedFileName = state.currentFileName || state.currentFileHandle.name || getAnalysisFileName();
          state.currentFileName = savedFileName;
          updateFileNameDisplay();
          saveCacheSafely(`sentence_board_file_cache_${savedFileName}`, content);
          showSaveCompletionMessages(`💾 ${savedFileName}에 전체 분석 정보를 덮어써 저장했습니다. (${saveSummary})`);
          return;
        } catch (error) {
          if (error?.name === "AbortError") {
            return;
          }
          console.warn("드래그 파일 핸들 쓰기 실패. 저장 위치 선택 창을 엽니다.", error);
          state.currentFileHandle = null;
          showSaveFeedback("⚠️ 드래그한 파일 핸들로 직접 쓰기에 실패하여 저장 위치 선택 창을 엽니다.");
        }
      }

      state.fileIoInFlight = "save-as";
      if (document.fullscreenElement) {
        await document.exitFullscreen().catch(() => {});
      }
      const suggestedName = normalizeTxtFileName(
        state.currentFileName || getAnalysisFileName(),
        getAnalysisFileName()
      );
      try {
        const res = await callLocalServerApi("/__whiteboard_api/save-as", {
          suggestedName,
          content
        });
        if (res?.busy) {
          showSaveFeedback(res.error || "⚠️ 이미 파일 탐색기 창이 열려 있습니다. 열려 있는 창을 확인해 주세요.");
          return;
        }
        if (res?.cancelled) {
          return;
        }
        if (res?.ok && res.filePath) {
          state.currentServerFilePath = res.filePath;
          state.currentFileHandle = null;
          state.currentFileName = res.fileName;
          updateFileNameDisplay();
          saveCacheSafely(`sentence_board_file_cache_${res.fileName}`, content);
          showSaveCompletionMessages(`💾 ${res.fileName}에 전체 분석 정보를 저장했습니다. (${saveSummary})`);
          window.focus();
          return;
        }
        alert(`⚠️ 파일 저장 중 오류가 발생했습니다: ${res?.error || "알 수 없는 오류"}`);
        return;
      } catch (err) {
        alert(`⚠️ 파일 저장 중 오류가 발생했습니다: ${err?.message || err}`);
        return;
      }
    }

    // "현재 TXT에 저장" (saveAs === false) 이고, 불러오기/저장 시점에 획득한 파일 핸들이 있는 경우 직접 덮어쓰기 시도
    if (!saveAs && state.currentFileHandle) {
      state.fileIoInFlight = "save-current";
      try {
        const saveSummary = getCurrentAnalysisSaveSummary();
        const content = buildAnalysisText();

        await writeTextToFileHandleWithRetry(state.currentFileHandle, content);
        void rememberRecentPickerHandle(state.currentFileHandle);

        const savedFileName = state.currentFileName || state.currentFileHandle.name || getAnalysisFileName();
        state.currentFileName = savedFileName;
        updateFileNameDisplay();

        // 최신 수정본 캐시 업데이트
        saveCacheSafely(`sentence_board_file_cache_${savedFileName}`, content);

        showSaveCompletionMessages(`💾 ${savedFileName}에 전체 분석 정보를 덮어써 저장했습니다. (${saveSummary})`);
        return;
      } catch (error) {
        if (error?.name === "AbortError") {
          return;
        }
        console.warn("기존 파일 핸들 쓰기 실패. 저장 위치 선택 창으로 전환합니다.", error);
        state.currentFileHandle = null;
      }
    }

    // "다른 이름으로 저장" (saveAs === true) 이거나 파일 핸들이 없는 경우 (Edge file:// 등)
    if (shouldUseNativeSaveFilePicker()) {
      state.fileIoInFlight = "save-as";
      if (document.fullscreenElement) {
        await document.exitFullscreen().catch(() => {});
      }
      try {
        const suggestedName = normalizeTxtFileName(
          state.currentFileName || getAnalysisFileName(),
          getAnalysisFileName()
        );
        const pickerOptions = {
          suggestedName,
          id: "whiteboard_ppt_board_picker",
          types: [
            {
              description: "Text file",
              accept: { "text/plain": [".txt"] }
            }
          ]
        };
        const startIn = getPickerStartIn();
        if (startIn) {
          pickerOptions.startIn = startIn;
        }
        const pickerResult = await openSaveFilePickerWithFallback(pickerOptions);
        if (pickerResult?.cancelled) {
          return;
        }
        if (pickerResult?.needsRetryClick) {
          const retryMsg = "⚠️ 이전 저장 폴더 경로가 변경되어 초기화했습니다. '다른 이름으로 저장'을 한 번 더 눌러 주세요.";
          showSaveFeedback(retryMsg);
          alert(retryMsg);
          return;
        }
        if (pickerResult?.postDialogError) {
          const err = pickerResult.postDialogError;
          const errMsg = `⚠️ 선택한 위치에는 저장할 수 없습니다 (${err?.name || "오류"}: ${err?.message || err}). 다른 폴더를 선택해 주세요.`;
          showSaveFeedback(errMsg);
          alert(errMsg);
          return;
        }
        const fileHandle = pickerResult?.handle;
        if (fileHandle) {
          void rememberRecentPickerHandle(fileHandle);
          const saveSummary = getCurrentAnalysisSaveSummary();
          const content = buildAnalysisText();

          try {
            await writeTextToFileHandleWithRetry(fileHandle, content);

            // 새 파일 정보로 활성 파일 핸들 및 파일명 즉시 갱신
            state.currentFileHandle = fileHandle;
            state.currentFileName = fileHandle.name;
            updateFileNameDisplay();

            saveCacheSafely(`sentence_board_file_cache_${fileHandle.name}`, content);
            showSaveCompletionMessages(`💾 ${fileHandle.name}에 전체 분석 정보를 저장했습니다. (${saveSummary})`);
            window.focus();
            return;
          } catch (writeError) {
            console.error("선택한 파일 핸들 쓰기 실패:", writeError);
            const failMsg = `⚠️ 파일 저장 중 오류가 발생했습니다 (${writeError?.name || "Error"}: ${writeError?.message || writeError}). OneDrive 동기화 잠금이나 읽기 전용 여부를 확인한 뒤 다시 저장해 주세요.`;
            showSaveFeedback(failMsg);
            alert(failMsg);
            return;
          }
        }
      } catch (error) {
        if (error?.name === "AbortError") {
          return;
        }
        console.warn("SaveFilePicker failed.", error);
      }
    }

    if (window.location.protocol === "file:") {
      showDirectFileSaveBlockedAlert();
    } else {
      alert("⚠️ 현재 브라우저 환경에서는 파일 직접 저장을 지원하지 않습니다. 폴더의 [영어시각화보드_실행.bat]을 더블클릭해 실행한 뒤 저장해 주세요.");
    }
  } finally {
    state.fileIoInFlight = null;
  }
}

function showSaveFeedback(message) {
  if (!elements.saveStatus) return;
  elements.saveStatus.textContent = message;
  elements.saveStatus.classList.add("is-visible");
  clearTimeout(state.saveFeedbackTimer);
  state.saveFeedbackTimer = setTimeout(() => {
    if (elements.saveStatus.textContent === message) {
      elements.saveStatus.textContent = "";
      elements.saveStatus.classList.remove("is-visible");
    }
  }, 3200);
}

function getAnalysisFileName() {
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
  return `sentence-analysis-${stamp}.txt`;
}

function buildAnalysisText() {
  const payload = buildAnalysisPayload();
  const saveSummary = getAnalysisSaveSummary(payload);
  const passages = Array.isArray(payload.passages) && payload.passages.length > 0
    ? payload.passages
    : [payload];
  const totalSentences = passages.reduce((sum, p) => sum + (Array.isArray(p.sentences) ? p.sentences.length : 0), 0);
  const lines = [
    EXPORT_MARKER,
    "영어 문장 분석 저장 파일",
    `저장 시각: ${payload.savedAt}`,
    `총 지문 수: ${passages.length}`,
    `총 문장 수: ${totalSentences}`,
    `[저장 요약] ${saveSummary}`,
    "",
    "[문장 및 성분 인덱스]"
  ];

  passages.forEach((passage, pIdx) => {
    if (passages.length > 1 || passage.passageTitle) {
      lines.push("");
      const titleSuffix = passage.passageTitle ? ` — ${passage.passageTitle}` : "";
      lines.push(`=== [프로젝트 지문 ${pIdx + 1} / ${passages.length}${titleSuffix}] ===`);
    }
    (Array.isArray(passage.sentences) ? passage.sentences : []).forEach((sentence) => {
      lines.push("");
      lines.push(`[문장 ${sentence.sentenceIndex}] ${sentence.text}`);
      lines.push(`  단어 수: ${sentence.wordCount}`);
      sentence.components.forEach((component) => {
        lines.push(`  - 성분 ${component.componentIndex}: id=${component.id}, lane=${component.lane}, role=${component.role}, order=${component.order}, wordIndex0=${component.startIndex}-${component.endIndex}, wordIndex1=${formatOneBasedRange(component.startIndex, component.endIndex)}, text="${component.text}"`);
      });
    });
  });

  lines.push("");
  lines.push(EXPORT_JSON_START);
  lines.push(JSON.stringify(payload, null, 2));
  lines.push(EXPORT_JSON_END);
  return lines.join("\n");
}

function getCurrentAnalysisSaveSummary() {
  syncActivePassageToProject();
  return getAnalysisSaveSummary({
    passages: state.passages,
    vocabularyItems: state.vocabularyItems,
    sentences: state.sentences,
    koreanTopic: state.koreanTopic
  });
}

function getAnalysisSaveSummary(payload) {
  const passages = Array.isArray(payload.passages) && payload.passages.length > 0
    ? payload.passages
    : [payload];
  let vocabularyCount = 0;
  let componentCount = 0;
  let abstractLevelCount = 0;
  let connectiveCount = 0;
  let hasTopic = false;

  passages.forEach((passage) => {
    const sentences = Array.isArray(passage.sentences) ? passage.sentences : [];
    const vocab = Array.isArray(passage.vocabularyItems) ? passage.vocabularyItems : [];
    vocabularyCount += vocab.filter((item) => item.term || item.location || item.meaning || item.insights || item.imageData).length;
    componentCount += sentences.reduce((count, sentence) => count + (Array.isArray(sentence.components) ? sentence.components.length : 0), 0);
    abstractLevelCount += sentences.filter((sentence) => Number(sentence.abstractLevel) > 1).length;
    connectiveCount += sentences.reduce((count, sentence) => count + (Array.isArray(sentence.connectiveIndexes) ? sentence.connectiveIndexes.length : 0), 0);
    if (passage.koreanTopic) hasTopic = true;
  });

  const passageSummary = passages.length > 1 ? `지문 ${passages.length}개 · ` : "";
  const topicSummary = hasTopic ? " · 주제 포함" : "";
  return `${passageSummary}어휘 ${vocabularyCount}개 · 문장 성분 ${componentCount}개 · 지문 단계 ${abstractLevelCount}건 · 연결어 ${connectiveCount}개${topicSummary}`;
}

function serializeSinglePassagePayload(passageEntry, passageIndex = 0) {
  let rawSentences = Array.isArray(passageEntry.sentences) ? passageEntry.sentences : [];
  const rawText = String(passageEntry.passageText || "").trim();
  if (rawSentences.length === 0 && rawText) {
    rawSentences = splitSentences(rawText).map((sentenceText, index) => ({
      id: `sentence-${index + 1}`,
      text: sentenceText,
      isImportant: false,
      abstractLevel: 1,
      connectiveIndexes: [],
      connectiveColors: {},
      wordCount: getPlainWords(sentenceText).length,
      components: analyzeSentence(sentenceText, index)
    }));
  }
  const analysisLevelCount = clamp(2, Number(passageEntry.analysisLevelCount) || 3, 9);
  const vocabularyItems = Array.isArray(passageEntry.vocabularyItems) ? passageEntry.vocabularyItems : [];

  return {
    passageIndex: passageIndex + 1,
    passageTitle: String(passageEntry.passageTitle || "").trim(),
    passageText: passageEntry.passageText || rawSentences.map((sentence) => sentence.text).join(" "),
    koreanTopic: passageEntry.koreanTopic || "",
    showKoreanTopicInShare: Boolean(passageEntry.showKoreanTopicInShare),
    currentSentenceIndex: clamp(0, Number(passageEntry.currentSentenceIndex) || 0, Math.max(0, rawSentences.length - 1)),
    componentSerial: passageEntry.componentSerial || 1,
    analysisLevelCount,
    passageShareMode: ["plain", "visual", "outline"].includes(passageEntry.passageShareMode) ? passageEntry.passageShareMode : "plain",
    hiddenPassageLevels: Array.isArray(passageEntry.hiddenPassageLevels) ? [...passageEntry.hiddenPassageLevels] : [],
    hiddenPassageSentenceIndexes: Array.isArray(passageEntry.hiddenPassageSentenceIndexes) ? [...passageEntry.hiddenPassageSentenceIndexes] : [],
    vocabularyItems: vocabularyItems.map((item) => ({
      id: item.id,
      term: item.term,
      location: item.location,
      meaning: item.meaning,
      insights: item.insights,
      imageData: item.imageData,
      imageName: item.imageName
    })),
    sentences: rawSentences.map((sentence, sentenceIndex) => ({
      id: sentence.id || `sentence-${sentenceIndex + 1}`,
      sentenceIndex: sentenceIndex + 1,
      text: sentence.text,
      isImportant: sentence.isImportant === true,
      abstractLevel: clamp(1, Number(sentence.abstractLevel) || 1, analysisLevelCount),
      connectiveIndexes: getSentenceConnectiveIndexes(sentence),
      connectiveColors: getSentenceConnectiveColorsMap(sentence),
      wordCount: Number.isFinite(sentence.wordCount) ? sentence.wordCount : getPlainWords(sentence.text).length,
      components: (Array.isArray(sentence.components) ? sentence.components : []).map((component, componentIndex) => ({
        id: component.id,
        sentenceIndex: sentenceIndex + 1,
        componentIndex: componentIndex + 1,
        text: component.text,
        role: component.role,
        lane: component.lane,
        order: component.order,
        startIndex: component.startIndex,
        endIndex: component.endIndex,
        modifierTargetId: component.modifierTargetId,
        modifierTargetStart: component.modifierTargetStart,
        modifierTargetEnd: component.modifierTargetEnd,
        modifierTargetIndexes: component.modifierTargetIndexes,
        pinnedAnchor: component.pinnedAnchor,
        anchorIndex: Number.isFinite(component.anchorIndex) ? component.anchorIndex : undefined,
        boxPercent: component.boxPercent,
        pinOrder: Number.isInteger(component.pinOrder) ? component.pinOrder : undefined,
        words: getComponentWords(component)
      }))
    }))
  };
}

function buildAnalysisPayload() {
  syncActivePassageToProject();
  const serializedPassages = state.passages.map((entry, idx) => serializeSinglePassagePayload(entry, idx));
  const activeIndex = clamp(0, state.currentPassageIndex, Math.max(0, serializedPassages.length - 1));
  const activePassage = serializedPassages[activeIndex] || serializeSinglePassagePayload(extractActivePassageEntry(), 0);

  return {
    version: 3,
    app: "sentence-presentation-board",
    savedAt: new Date().toISOString(),
    currentPassageIndex: activeIndex,
    passages: serializedPassages,
    passageTitle: activePassage.passageTitle,
    passageText: activePassage.passageText,
    koreanTopic: activePassage.koreanTopic,
    showKoreanTopicInShare: activePassage.showKoreanTopicInShare,
    currentSentenceIndex: activePassage.currentSentenceIndex,
    componentSerial: activePassage.componentSerial,
    analysisLevelCount: activePassage.analysisLevelCount,
    settings: { ...state.settings },
    passageShareMode: activePassage.passageShareMode,
    hiddenPassageLevels: activePassage.hiddenPassageLevels,
    hiddenPassageSentenceIndexes: activePassage.hiddenPassageSentenceIndexes,
    vocabularyItems: activePassage.vocabularyItems,
    sentences: activePassage.sentences
  };
}

function formatOneBasedRange(startIndex, endIndex) {
  if (!Number.isFinite(Number(startIndex)) || !Number.isFinite(Number(endIndex))) {
    return "unknown";
  }
  return `${Number(startIndex) + 1}-${Number(endIndex)}`;
}

async function triggerNativeAnalysisImport() {
  if (state.fileIoInFlight) {
    if (state.fileIoInFlight === "open" || state.fileIoInFlight === "save-as") {
      void focusOpenLocalDialogIfBusy();
      showSaveFeedback("⚠️ 이미 파일 탐색기 창이 열려 있습니다. 열려 있는 창을 먼저 완료하거나 닫아 주세요.");
    } else {
      showSaveFeedback("⏳ 이전 파일 작업을 처리하는 중입니다…");
    }
    return;
  }

  state.preferInputFileImport = false;
  if (elements.inputMessage) {
    elements.inputMessage.style.color = "";
    elements.inputMessage.textContent = "파일 선택 창을 여는 중…";
  }

  state.fileIoInFlight = "open";
  try {
    const isLocalServerReady = await ensureLocalServerApi();
    if (!isLocalServerReady && isLocalServerHost()) {
      if (elements.inputMessage && elements.inputMessage.textContent === "파일 선택 창을 여는 중…") {
        elements.inputMessage.textContent = "";
      }
      alert(
        "⚠️ 로컬 실행기 서버와 연결되지 않았습니다. 폴더의 [영어시각화보드_실행.bat]을 다시 더블클릭해 실행해 주세요."
      );
      return;
    }

    // 로컬 실행기(launch-board.js) 환경: Chrome 정책과 무관하게 Windows 탐색기 열기 API 사용
    if (isLocalServerReady) {
      if (document.fullscreenElement) {
        await document.exitFullscreen().catch(() => {});
      }
      try {
        const res = await callLocalServerApi("/__whiteboard_api/open", {});
        if (res?.busy) {
          const busyMsg = res.error || "⚠️ 이미 파일 탐색기 창이 열려 있습니다. 열려 있는 창을 확인해 주세요.";
          if (elements.inputMessage) {
            elements.inputMessage.style.color = "var(--color-primary)";
            elements.inputMessage.textContent = busyMsg;
          }
          showSaveFeedback(busyMsg);
          return;
        }
        if (res?.cancelled) {
          if (elements.inputMessage && elements.inputMessage.textContent === "파일 선택 창을 여는 중…") {
            elements.inputMessage.textContent = "";
          }
          return;
        }
        if (res?.ok && typeof res.content === "string") {
          if (!res.content.trim()) {
            throw new Error("파일 내용이 비어 있습니다.");
          }
          saveCacheSafely(`sentence_board_file_cache_${res.fileName}`, res.content);
          importAnalysisTxt(res.content, {
            fileName: res.fileName,
            fileHandle: null,
            serverFilePath: res.filePath
          });
          if (elements.inputMessage) {
            elements.inputMessage.style.color = "";
          }
          window.focus();
          return;
        }
        throw new Error(res?.error || "파일을 열지 못했습니다.");
      } catch (error) {
        console.error("TXT 불러오기 실패:", error);
        const errMsg = error?.message || String(error);
        if (elements.inputMessage) {
          elements.inputMessage.style.color = "var(--color-danger, #b00020)";
          elements.inputMessage.textContent = `불러오기 실패: ${errMsg}`;
        }
        alert(`지문을 불러오지 못했습니다: ${errMsg}`);
        return;
      }
    }

    try {
      const pickerOptions = {
        id: "whiteboard_ppt_board_picker",
        types: [
          {
            description: "Text file",
            accept: { "text/plain": [".txt"] }
          }
        ]
      };
      const startIn = getPickerStartIn();
      if (startIn) {
        pickerOptions.startIn = startIn;
      }
      const [fileHandle] = await openFilePickerWithFallback(pickerOptions);
      if (!fileHandle) {
        if (elements.inputMessage && elements.inputMessage.textContent === "파일 선택 창을 여는 중…") {
          elements.inputMessage.textContent = "";
        }
        return;
      }

      void rememberRecentPickerHandle(fileHandle);
      const resultText = await readTextFromFileHandle(fileHandle);
      if (!resultText.trim()) {
        throw new Error("파일 내용이 비어 있습니다.");
      }
      saveCacheSafely(`sentence_board_file_cache_${fileHandle.name}`, resultText);
      importAnalysisTxt(resultText, { fileName: fileHandle.name, fileHandle });
      if (elements.inputMessage) {
        elements.inputMessage.style.color = "";
      }
      window.focus();
    } catch (error) {
      if (isAbortError(error)) {
        if (elements.inputMessage && elements.inputMessage.textContent === "파일 선택 창을 여는 중…") {
          elements.inputMessage.textContent = "";
        }
        return;
      }
      if (error?.name === "SecurityError") {
        openAnalysisFileInputFallback();
        return;
      }
      console.error("TXT 불러오기 실패:", error);
      const errMsg = error?.message || String(error);
      if (elements.inputMessage) {
        elements.inputMessage.style.color = "var(--color-danger, #b00020)";
        elements.inputMessage.textContent = `불러오기 실패: ${errMsg}`;
      }
      alert(`지문을 불러오지 못했습니다: ${errMsg}`);
    }
  } finally {
    state.fileIoInFlight = null;
  }
}

function triggerAnalysisImport() {
  // label[for=analysisFileInput] 클릭으로 네이티브 파일창이 열리므로
  // 여기서는 상태 메시지만 갱신한다. (Chrome 호환: 프로그래밍 click/FSA 미사용)
  state.preferInputFileImport = false;
  if (elements.inputMessage) {
    elements.inputMessage.style.color = "";
    elements.inputMessage.textContent = "파일 선택 창을 여는 중…";
  }
}

function handleAnalysisFileSelected(event) {
  const file = event.target.files?.[0];
  if (!file) {
    if (elements.inputMessage && elements.inputMessage.textContent === "파일 선택 창을 여는 중…") {
      elements.inputMessage.textContent = "";
    }
    return;
  }

  state.preferInputFileImport = false;
  if (elements.inputMessage) {
    elements.inputMessage.style.color = "";
    elements.inputMessage.textContent = `"${file.name}" 불러오는 중…`;
  }

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const resultText = String(reader.result || "");
      if (!resultText.trim()) {
        throw new Error("파일 내용이 비어 있습니다.");
      }
      // 기존 TXT 불러오기로 가져온 최신 데이터를 즉시 로컬 스토리지 캐시에 동기화
      saveCacheSafely(`sentence_board_file_cache_${file.name}`, resultText);
      importAnalysisTxt(resultText, { fileName: file.name, fileHandle: null });
      if (elements.inputMessage) {
        elements.inputMessage.style.color = "";
      }
    } catch (error) {
      console.error("TXT 불러오기 실패:", error);
      if (elements.inputMessage) {
        elements.inputMessage.style.color = "var(--color-danger, #b00020)";
        elements.inputMessage.textContent = `불러오기 실패: ${error.message || error}`;
      }
      alert(`지문을 불러오지 못했습니다: ${error.message || error}`);
    } finally {
      if (event.target) {
        event.target.value = "";
      }
    }
  };
  reader.onerror = () => {
    const message = "파일을 읽는 중 오류가 발생했습니다.";
    if (elements.inputMessage) {
      elements.inputMessage.style.color = "var(--color-danger, #b00020)";
      elements.inputMessage.textContent = message;
    }
    alert(message);
    if (event.target) {
      event.target.value = "";
    }
  };
  reader.readAsText(file, "utf-8");
}

function saveCacheSafely(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (error) {
    console.warn(`[Storage Warning] 로컬 스토리지 캐시 저장에 실패하였습니다 (${key}):`, error);
  }
}

function importAnalysisTxt(content, fileMeta = {}) {
  const trimmed = content.trim();
  const isAnalysisFile = trimmed.startsWith(EXPORT_MARKER) || trimmed.includes(EXPORT_MARKER);

  if (isAnalysisFile) {
    try {
      const payload = parseAnalysisTxt(trimmed);
      const loaded = normalizeImportedAnalysis(payload);
      ensureProjectPassagesInitialized();

      const replacesWholeProject = loaded.passages.length > 1 || state.passages.length <= 1;
      if (replacesWholeProject) {
        state.passages = loaded.passages;
        state.currentPassageIndex = loaded.currentPassageIndex;
        if (fileMeta.fileName !== undefined) {
          state.currentFileName = fileMeta.fileName;
          state.currentFileHandle = fileMeta.fileHandle || null;
          state.currentServerFilePath = fileMeta.serverFilePath || null;
          updateFileNameDisplay();
        }
      } else {
        state.passages[state.currentPassageIndex] = loaded.passages[0];
      }

      applyPassageEntryToActiveState(state.passages[state.currentPassageIndex]);
      state.settings = { ...state.settings, ...loaded.settings };
      state.hasLoadedAnalysis = state.sentences.length > 0;
      updateProjectPassageBar();

      if (state.passages.length > 1) {
        elements.inputMessage.textContent = `저장된 프로젝트 분석 결과를 불러왔습니다. (현재 지문 ${state.currentPassageIndex + 1} / ${state.passages.length}) 아래 '2단계-어휘 분석 시작'을 누르시면 적용됩니다.`;
      } else {
        elements.inputMessage.textContent = "저장된 분석 결과를 불러왔습니다. 아래 '2단계-어휘 분석 시작'을 누르시면 적용됩니다.";
      }
    } catch (error) {
      console.warn("분석 JSON 파싱 실패, 순수 지문 본문 추출 폴백 시도:", error);
      try {
        const plainText = extractPassageTextFromDamagedTxt(trimmed);
        if (state.passages.length <= 1 && fileMeta.fileName !== undefined) {
          state.currentFileName = fileMeta.fileName;
          state.currentFileHandle = fileMeta.fileHandle || null;
          state.currentServerFilePath = fileMeta.serverFilePath || null;
          updateFileNameDisplay();
        }
        loadAsPlainPassage(plainText);
        elements.inputMessage.style.color = "var(--color-primary)";
        elements.inputMessage.textContent = "⚠️ 분석 파일 복원에 실패하여 지문 텍스트만 추출해 불러왔습니다. 아래 '2단계-어휘 분석 시작'을 누르면 새로 분석됩니다.";
      } catch (fallbackError) {
        throw new Error(`분석 파일 복원 및 지문 추출에 실패했습니다: ${fallbackError.message}`);
      }
    }
  } else {
    if (state.passages.length <= 1 && fileMeta.fileName !== undefined) {
      state.currentFileName = fileMeta.fileName;
      state.currentFileHandle = fileMeta.fileHandle || null;
      state.currentServerFilePath = fileMeta.serverFilePath || null;
      updateFileNameDisplay();
    }
    loadAsPlainPassage(trimmed);
  }
}

function extractPassageTextFromDamagedTxt(content) {
  // 1. JSON이 존재하지만 파싱 에러(SyntaxError)가 난 경우를 대비해 passageText 값 추출 시도
  const start = content.indexOf(EXPORT_JSON_START);
  const end = content.indexOf(EXPORT_JSON_END);
  if (start !== -1 && end > start) {
    const jsonText = content.slice(start + EXPORT_JSON_START.length, end).trim();
    const match = jsonText.match(/"passageText"\s*:\s*"((?:[^"\\]|\\.)*)"/);
    if (match && match[1]) {
      try {
        return JSON.parse(`"${match[1]}"`);
      } catch (e) {
        return match[1];
      }
    }
  }

  // 2. JSON에서 추출이 안 되는 경우, [문장 N] 라인들에서 문장 텍스트 추출 시도
  const lines = content.split(/\r?\n/);
  const sentences = [];
  lines.forEach((line) => {
    const trimmedLine = line.trim();
    const match = trimmedLine.match(/^\[문장\s*\d+\]\s*(.+)$/i);
    if (match && match[1]) {
      sentences.push(match[1].trim());
    }
  });

  if (sentences.length > 0) {
    return sentences.join(" ");
  }

  throw new Error("분석 파일 내에서 영어 지문을 추출할 수 없습니다.");
}

function loadAsPlainPassage(content) {
  if (!content) {
    throw new Error("빈 텍스트 파일입니다.");
  }
  elements.passageInput.value = content;
  state.passageText = content;
  state.sentences = [];
  state.hasLoadedAnalysis = false;
  syncActivePassageToProject();
  updateProjectPassageBar();
  elements.inputMessage.textContent = "지문 텍스트를 불러왔습니다. 아래 '2단계-어휘 분석 시작'을 누르시면 분석이 시작됩니다.";
}

function parseAnalysisTxt(content) {
  const start = content.indexOf(EXPORT_JSON_START);
  const end = content.indexOf(EXPORT_JSON_END);
  if (start !== -1 && end > start) {
    const jsonText = content.slice(start + EXPORT_JSON_START.length, end).trim();
    return JSON.parse(jsonText);
  }

  const trimmed = content.trim();
  if (trimmed.startsWith("{")) {
    return JSON.parse(trimmed);
  }

  throw new Error("이 앱에서 저장한 분석 TXT 파일이 아닙니다.");
}

function normalizeSinglePassageData(rawPassage, allowEmpty = false) {
  const rawSentences = Array.isArray(rawPassage?.sentences) ? rawPassage.sentences : [];
  let sentences = rawSentences
    .map((sentence, sentenceIndex) => normalizeImportedSentence(sentence, sentenceIndex))
    .filter(Boolean);

  const fallbackPassageText = String(rawPassage?.passageText || "").trim();
  if (sentences.length === 0 && fallbackPassageText) {
    sentences = splitSentences(fallbackPassageText).map((sentenceText, index) => ({
      id: `sentence-${index + 1}`,
      text: sentenceText,
      isImportant: false,
      abstractLevel: 1,
      connectiveIndexes: [],
      connectiveColors: {},
      wordCount: getPlainWords(sentenceText).length,
      components: analyzeSentence(sentenceText, index)
    }));
  }

  const normalized = {
    passageTitle: typeof rawPassage?.passageTitle === "string" ? rawPassage.passageTitle.trim() : "",
    passageText: String(rawPassage?.passageText || sentences.map((sentence) => sentence.text).join(" ")),
    koreanTopic: typeof rawPassage?.koreanTopic === "string" ? rawPassage.koreanTopic : "",
    showKoreanTopicInShare: Boolean(rawPassage?.showKoreanTopicInShare),
    sentences,
    currentSentenceIndex: sentences.length > 0 ? clamp(0, Number(rawPassage?.currentSentenceIndex) || 0, sentences.length - 1) : 0,
    componentSerial: Math.max(Number(rawPassage?.componentSerial) || 1, countImportedComponents(sentences) + 1),
    analysisLevelCount: clamp(2, Number(rawPassage?.analysisLevelCount) || 3, 9),
    passageShareMode: ["plain", "visual", "outline"].includes(rawPassage?.passageShareMode) ? rawPassage.passageShareMode : "plain",
    hiddenPassageLevels: Array.isArray(rawPassage?.hiddenPassageLevels)
      ? rawPassage.hiddenPassageLevels.map((level) => Number(level)).filter((level) => Number.isInteger(level) && level > 0)
      : [],
    hiddenPassageSentenceIndexes: Array.isArray(rawPassage?.hiddenPassageSentenceIndexes)
      ? rawPassage.hiddenPassageSentenceIndexes.map((idx) => Number(idx)).filter((idx) => Number.isInteger(idx) && idx >= 0)
      : [],
    vocabularyItems: Array.isArray(rawPassage?.vocabularyItems) ? rawPassage.vocabularyItems : []
  };

  if (!hasPassageEntryContent(normalized) && !allowEmpty) {
    throw new Error("불러올 문장이 없습니다.");
  }

  return normalized;
}

function normalizeImportedAnalysis(payload) {
  if (!payload || (!Array.isArray(payload.sentences) && !Array.isArray(payload.passages))) {
    throw new Error("TXT 파일 안에 문장 분석 데이터가 없습니다.");
  }

  const settings = typeof payload.settings === "object" && payload.settings ? payload.settings : {};

  if (Array.isArray(payload.passages) && payload.passages.length > 0) {
    const allowEmpty = payload.passages.length > 1;
    const passages = payload.passages.map((p) => normalizeSinglePassageData(p, allowEmpty));
    const hasAnyContent = passages.some((p) => hasPassageEntryContent(p));
    if (!hasAnyContent) {
      throw new Error("불러올 문장이 없습니다.");
    }
    const currentPassageIndex = clamp(0, Number(payload.currentPassageIndex) || 0, passages.length - 1);
    return {
      ...passages[currentPassageIndex],
      passages,
      currentPassageIndex,
      settings
    };
  }

  const single = normalizeSinglePassageData(payload, false);
  return {
    ...single,
    passages: [single],
    currentPassageIndex: 0,
    settings
  };
}

function normalizeImportedSentence(sentence, sentenceIndex) {
  const text = String(sentence?.text || "").trim();
  if (!text) {
    return null;
  }

  const components = Array.isArray(sentence.components) && sentence.components.length > 0
    ? sentence.components.map((component, componentIndex) => normalizeImportedComponent(component, sentenceIndex, componentIndex)).filter(Boolean)
    : analyzeSentence(text, sentenceIndex);

  const normalizedSentence = {
    id: String(sentence.id || `sentence-${sentenceIndex + 1}`),
    text,
    isImportant: sentence.isImportant === true,
    abstractLevel: Number.isInteger(Number(sentence.abstractLevel)) ? Number(sentence.abstractLevel) : 1,
    connectiveIndexes: Array.isArray(sentence.connectiveIndexes) ? sentence.connectiveIndexes : [],
    connectiveColors: typeof sentence.connectiveColors === "object" && sentence.connectiveColors !== null ? sentence.connectiveColors : {},
    wordCount: Number.isFinite(Number(sentence.wordCount)) ? Number(sentence.wordCount) : getPlainWords(text).length,
    components
  };
  repairSentenceComponentIndices(normalizedSentence);
  return normalizedSentence;
}

function normalizeImportedComponent(component, sentenceIndex, componentIndex) {
  const role = ROLE_BY_VALUE[component?.role] ? component.role : "adverb";
  const lane = component?.lane === "major" || component?.lane === "minor" ? component.lane : ROLE_BY_VALUE[role].lane;
  const text = String(component?.text || "").trim();
  if (!text) {
    return null;
  }

  const startIndex = Number(component?.startIndex);
  const endIndex = Number(component?.endIndex);
  const modifierTargetStart = Number(component?.modifierTargetStart);
  const modifierTargetEnd = Number(component?.modifierTargetEnd);
  const anchorIndex = Number(component?.anchorIndex);
  const boxPercent = Number(component?.boxPercent);
  return {
    // 저장 파일에 중복 id가 있을 수 있으므로 불러올 때 항상 고유 id를 새로 부여한다.
    // (수식 대상은 modifierTargetIndexes(단어 인덱스)로 복원되므로 id 변경의 영향이 없다)
    id: `s${sentenceIndex + 1}-c${componentIndex + 1}`,
    text,
    role,
    lane,
    order: Number.isFinite(Number(component?.order)) ? Number(component.order) : componentIndex + 1,
    startIndex: Number.isFinite(startIndex) ? startIndex : undefined,
    endIndex: Number.isFinite(endIndex) ? endIndex : undefined,
    modifierTargetStart: Number.isFinite(modifierTargetStart) ? modifierTargetStart : undefined,
    modifierTargetEnd: Number.isFinite(modifierTargetEnd) ? modifierTargetEnd : undefined,
    modifierTargetIndexes: Array.isArray(component?.modifierTargetIndexes)
      ? component.modifierTargetIndexes.map((index) => Number(index)).filter((index) => Number.isInteger(index) && index >= 0)
      : undefined,
    pinnedAnchor: component?.pinnedAnchor === true ? true : undefined,
    anchorIndex: Number.isFinite(anchorIndex) ? anchorIndex : undefined,
    boxPercent: Number.isFinite(boxPercent) ? boxPercent : undefined,
    pinOrder: Number.isInteger(component?.pinOrder) ? Number(component.pinOrder) : undefined
  };
}

function countImportedComponents(sentences) {
  return sentences.reduce((count, sentence) => count + sentence.components.length, 0);
}

function clamp(min, value, max) {
  return Math.max(min, Math.min(value, max));
}

function updateNavButtons() {
  const isFirst = state.currentSentenceIndex === 0;
  const isLast = state.currentSentenceIndex >= state.sentences.length - 1;
  const minorCount = getCurrentMinorCount();
  const isFirstPresentationStep = isFirst && state.minorRevealCount === 0;
  const isLastPresentationStep = isLast && state.minorRevealCount >= minorCount;

  [elements.editFirstButton, elements.editPrevButton].forEach((button) => {
    button.disabled = isFirst;
  });
  elements.presentPrevButton.disabled = isFirstPresentationStep;

  [elements.editLastButton, elements.editNextButton].forEach((button) => {
    button.disabled = isLast;
  });
  elements.presentNextButton.disabled = isLastPresentationStep;
  elements.presentFirstSentenceButton.disabled = isFirst;
  elements.presentLastSentenceButton.textContent = isLast ? "4단계-문장 분석" : "마지막 문장";
  // "마지막 문장"(마지막 문장으로 이동) / "4단계-문장 분석"(4단계 수정 화면으로 이동) 모두 항상 유효한 동작이므로 비활성화하지 않는다.
  elements.presentLastSentenceButton.disabled = state.sentences.length === 0;
}

function updateFileNameDisplay() {
  const fileName = state.currentFileName ? String(state.currentFileName).trim() : "";

  if (elements.projectFileNameBadge) {
    if (fileName) {
      elements.projectFileNameBadge.textContent = `📄 ${fileName}`;
      let linkDesc = "저장 시 1회 위치 지정 필요";
      if (isDirectFileBlocked()) {
        linkDesc = "index.html 직접 실행 - 저장 차단됨";
      } else if (state.currentServerFilePath) {
        linkDesc = "원본 직접 덮어쓰기 연결됨";
      } else if (state.currentFileHandle) {
        linkDesc = isLocalServerHost()
          ? "드래그 파일 직접 덮어쓰기 연결됨"
          : "파일 핸들 직접 덮어쓰기 연결됨";
      }
      elements.projectFileNameBadge.title = `현재 열려 있는 TXT 파일: ${fileName} (${linkDesc})`;
      elements.projectFileNameBadge.classList.add("has-file");
      elements.projectFileNameBadge.classList.remove("is-empty");
    } else {
      elements.projectFileNameBadge.textContent = "📄 열린 TXT 없음";
      elements.projectFileNameBadge.title = "현재 열려 있는 TXT 파일이 없습니다.";
      elements.projectFileNameBadge.classList.remove("has-file");
      elements.projectFileNameBadge.classList.add("is-empty");
    }
  }

  if (elements.fileNameDisplay) {
    if (fileName) {
      elements.fileNameDisplay.textContent = fileName;
      elements.fileNameDisplay.classList.remove("hidden");
    } else {
      elements.fileNameDisplay.textContent = "";
      elements.fileNameDisplay.classList.add("hidden");
    }
  }
}

function isValidFileSystemHandle(handle) {
  return Boolean(
    handle &&
    typeof handle === "object" &&
    (handle.kind === "file" || handle.kind === "directory")
  );
}

function getPickerStartIn() {
  if (isValidFileSystemHandle(state.currentFileHandle)) {
    return state.currentFileHandle;
  }
  if (isValidFileSystemHandle(state.recentPickerHandle)) {
    return state.recentPickerHandle;
  }
  return undefined;
}

function openPickerHandleDatabase() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) {
      reject(new Error("IndexedDB is not available."));
      return;
    }

    const request = window.indexedDB.open(PICKER_HANDLE_DATABASE, 1);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(PICKER_HANDLE_STORE)) {
        database.createObjectStore(PICKER_HANDLE_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function rememberRecentPickerHandle(fileHandle) {
  if (!isValidFileSystemHandle(fileHandle)) return;
  state.recentPickerHandle = fileHandle;

  try {
    const database = await openPickerHandleDatabase();
    await new Promise((resolve, reject) => {
      const transaction = database.transaction(PICKER_HANDLE_STORE, "readwrite");
      transaction.objectStore(PICKER_HANDLE_STORE).put(fileHandle, RECENT_PICKER_HANDLE_KEY);
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
    database.close();
  } catch (error) {
    console.warn("최근 작업 폴더 정보를 저장하지 못했습니다.", error);
  }
}

async function clearRecentPickerHandle() {
  state.recentPickerHandle = null;
  try {
    const database = await openPickerHandleDatabase();
    await new Promise((resolve, reject) => {
      const transaction = database.transaction(PICKER_HANDLE_STORE, "readwrite");
      transaction.objectStore(PICKER_HANDLE_STORE).delete(RECENT_PICKER_HANDLE_KEY);
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
    database.close();
  } catch (error) {
    console.warn("최근 작업 폴더 정보를 초기화하지 못했습니다.", error);
  }
}

async function restoreRecentPickerHandle() {
  try {
    const database = await openPickerHandleDatabase();
    const fileHandle = await new Promise((resolve, reject) => {
      const transaction = database.transaction(PICKER_HANDLE_STORE, "readonly");
      const request = transaction.objectStore(PICKER_HANDLE_STORE).get(RECENT_PICKER_HANDLE_KEY);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
    database.close();
    if (!isValidFileSystemHandle(fileHandle)) {
      return;
    }
    if (fileHandle.kind === "file" && typeof fileHandle.queryPermission === "function") {
      try {
        const perm = await fileHandle.queryPermission({ mode: "read" });
        if (perm === "denied") {
          void clearRecentPickerHandle();
          return;
        }
        if (perm === "granted" && typeof fileHandle.getFile === "function") {
          await fileHandle.getFile();
        }
      } catch (_verifyErr) {
        void clearRecentPickerHandle();
        return;
      }
    }
    state.recentPickerHandle = fileHandle;
  } catch (error) {
    console.warn("최근 작업 폴더 정보를 불러오지 못했습니다.", error);
  }
}



function goToInputStart() {
  state.currentSentenceIndex = 0;
  if (elements.passageTitleInput) {
    elements.passageTitleInput.value = state.passageTitle || "";
  }
  if (elements.passageInput && state.sentences.length > 0) {
    elements.passageInput.value = state.passageText;
  }
  setScreenOff(false);
  setMode("input");
}

function setScreenOff(isOff) {
  if (isOff) {
    presentToolsFeature?.cleanupAll?.();
  }
  elements.screenOffOverlay.classList.toggle("hidden", !isOff);
}

function bindEvents() {
  elements.passageForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const inputVal = elements.passageInput.value.trim();
    const isUnchanged = isPassageInputUnchanged(inputVal);
    if (state.hasLoadedAnalysis || isUnchanged) {
      state.hasLoadedAnalysis = false;
      elements.inputMessage.textContent = "";
      syncActivePassageToProject();
      updateProjectPassageBar();
      setMode("vocabulary");
    } else {
      const count = preparePresentation();
      if (count === 0) {
        elements.inputMessage.textContent = "영어 지문을 먼저 입력해 주세요.";
        return;
      }
      elements.inputMessage.textContent = "";
      syncActivePassageToProject();
      updateProjectPassageBar();
      setMode("vocabulary");
    }
  });

  elements.passageInput.addEventListener("input", () => {
    state.hasLoadedAnalysis = false;
    updateProjectPassageBar();
  });

  elements.sampleButton.addEventListener("click", () => {
    elements.passageInput.value = SAMPLE_TEXT;
    state.passageText = SAMPLE_TEXT;
    state.sentences = [];
    state.hasLoadedAnalysis = false;
    elements.inputMessage.textContent = "";
    if (state.passages.length <= 1) {
      state.currentFileName = null;
      state.currentFileHandle = null;
      state.currentServerFilePath = null;
      updateFileNameDisplay();
    }
    syncActivePassageToProject();
    updateProjectPassageBar();
  });

  elements.clearButton.addEventListener("click", () => {
    pushHistoryState();
    applyPassageEntryToActiveState(createEmptyPassageEntry());
    state.hasLoadedAnalysis = false;
    state.activeConnectiveColor = "yellow";
    if (state.passages.length <= 1) {
      state.currentFileName = null;
      state.currentFileHandle = null;
      state.currentServerFilePath = null;
      updateFileNameDisplay();
    }
    syncActivePassageToProject();
    updateProjectPassageBar();
    elements.inputMessage.textContent = "현재 지문과 2~7단계 분석 내용이 모두 초기화되었습니다.";
    if (elements.editMessage) elements.editMessage.textContent = "";
    if (elements.vocabularyMessage) elements.vocabularyMessage.textContent = "";
    vocabularyFeature.renderAnalysis();
  });

  if (elements.koreanTopicInput) {
    elements.koreanTopicInput.addEventListener("input", (e) => {
      state.koreanTopic = e.target.value;
      updateProjectPassageBar();
    });
  }

  if (elements.passageTitleInput) {
    elements.passageTitleInput.addEventListener("input", (e) => {
      state.passageTitle = e.target.value.trim();
      updateProjectPassageBar();
    });
  }

  elements.prevPassageButton?.addEventListener("click", () => {
    goToProjectPassage(state.currentPassageIndex - 1);
  });
  elements.nextPassageButton?.addEventListener("click", () => {
    goToProjectPassage(state.currentPassageIndex + 1);
  });
  elements.renamePassageButton?.addEventListener("click", renameCurrentProjectPassage);
  elements.passageProjectSelect?.addEventListener("change", (event) => {
    const idx = Number(event.target.value);
    if (Number.isInteger(idx)) {
      goToProjectPassage(idx);
    }
  });
  elements.addPassageButton?.addEventListener("click", addProjectPassage);
  elements.deletePassageButton?.addEventListener("click", deleteCurrentProjectPassage);
  elements.deleteAllPassagesButton?.addEventListener("click", deleteAllProjectPassages);

  if (elements.koreanTopicShareToggle) {
    elements.koreanTopicShareToggle.addEventListener("click", () => {
      state.showKoreanTopicInShare = !state.showKoreanTopicInShare;
      renderAnalysisView();
    });
  }

  if (elements.passageShareTopicCard) {
    elements.passageShareTopicCard.addEventListener("click", () => {
      showPassageShareTopicModal();
    });
    elements.passageShareTopicCard.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        showPassageShareTopicModal();
      }
    });
  }

  if (elements.passageShareTopicMaskButton) {
    elements.passageShareTopicMaskButton.addEventListener("click", (event) => {
      event.stopPropagation();
      state.isKoreanTopicRevealed = false;
      renderPassageShareTopicBanner();
    });
  }

  if (elements.inputImportButton && elements.analysisFileInput) {
    elements.inputImportButton.addEventListener("click", (event) => {
      if (
        isLocalServerHost() ||
        state.localServerApiReady ||
        shouldUseNativeOpenFilePicker()
      ) {
        event.preventDefault();
        void triggerNativeAnalysisImport();
        return;
      }
      if (event.target === elements.analysisFileInput) {
        return;
      }
      triggerAnalysisImport();
    });
    elements.analysisFileInput.addEventListener("change", handleAnalysisFileSelected);
    elements.analysisFileInput.addEventListener("cancel", () => {
      if (elements.inputMessage && elements.inputMessage.textContent === "파일 선택 창을 여는 중…") {
        elements.inputMessage.textContent = "";
      }
    });
  } else {
    console.error("TXT 불러오기 버튼 또는 파일 input을 찾지 못했습니다.", {
      button: Boolean(elements.inputImportButton),
      input: Boolean(elements.analysisFileInput)
    });
  }
  elements.applySentenceTextButton.addEventListener("click", updateSentenceText);
  elements.toggleImportantButton.addEventListener("click", toggleImportantSentence);
  elements.addSentenceButton.addEventListener("click", insertNewSentence);
  elements.deleteSentenceButton.addEventListener("click", deleteCurrentSentence);

  elements.headerInputButton.addEventListener("click", () => goToWorkflowMode("input"));
  elements.headerVocabularyButton.addEventListener("click", () => goToWorkflowMode("vocabulary"));
  elements.headerVocabularyShareButton.addEventListener("click", () => goToWorkflowMode("vocabulary-share"));
  elements.headerEditButton.addEventListener("click", () => goToWorkflowMode("edit"));
  elements.headerPresentButton.addEventListener("click", () => goToWorkflowMode("present"));
  elements.headerAnalysisButton.addEventListener("click", () => goToWorkflowMode("analysis"));
  elements.headerPassageShareButton.addEventListener("click", () => goToWorkflowMode("passage-share"));
  if (elements.headerUndoButton) elements.headerUndoButton.addEventListener("click", undoState);
  if (elements.headerRedoButton) elements.headerRedoButton.addEventListener("click", redoState);
  elements.headerSaveTxtButton.addEventListener("click", (event) => handleHeaderSaveClick(event, false));
  elements.headerSaveAsTxtButton.addEventListener("click", (event) => handleHeaderSaveClick(event, true));
  if (elements.retryLocalServerButton) {
    elements.retryLocalServerButton.addEventListener("click", () => {
      void tryUpgradeFileToLocalhost({ userInitiated: true });
    });
  }
  if (elements.dismissDirectFileNoticeButton) {
    elements.dismissDirectFileNoticeButton.addEventListener("click", () => {
      state.directFileNoticeDismissed = true;
      updateDirectFileNoticeBanner();
    });
  }
  bindExternalFileDropEvents();
  bindWindowFocusSync();

  elements.plainShareModeButton.addEventListener("click", () => {
    state.passageShareMode = "plain";
    renderPassageShareView();
  });
  elements.visualShareModeButton.addEventListener("click", () => {
    state.passageShareMode = "visual";
    renderPassageShareView();
  });
  elements.outlineShareModeButton.addEventListener("click", () => {
    state.passageShareMode = "outline";
    renderPassageShareView();
  });
  elements.passageShareFullscreenButton.addEventListener("click", togglePassageShareFullscreen);
  elements.outlineSelectAllBtn?.addEventListener("click", toggleSelectAllOutlineSentences);
  elements.outlineDeselectAllBtn?.addEventListener("click", deselectAllOutlineSentences);
  elements.outlineHideSelectedBtn?.addEventListener("click", hideSelectedOutlineSentences);
  elements.outlineShowSelectedBtn?.addEventListener("click", showSelectedOutlineSentences);
  elements.outlineShowAllBtn?.addEventListener("click", showAllOutlineSentences);
  elements.analysisLevelCount.addEventListener("change", () => {
    state.analysisLevelCount = clamp(2, Number(elements.analysisLevelCount.value) || 3, 9);
    state.sentences.forEach((sentence) => {
      sentence.abstractLevel = clamp(1, Number(sentence.abstractLevel) || 1, state.analysisLevelCount);
    });
    renderAnalysisView();
  });
  elements.presentFitButton.addEventListener("click", togglePresentFullscreen);
  document.addEventListener("fullscreenchange", handleFullscreenChange);
  elements.presentFirstSentenceButton.addEventListener("click", goToPresentationFirstSentence);
  elements.presentLastSentenceButton.addEventListener("click", handlePresentationLastButton);
  elements.screenOnButton.addEventListener("click", () => setScreenOff(false));
  elements.screenOffOverlay.addEventListener("click", (event) => {
    if (event.target === elements.screenOffOverlay) {
      setScreenOff(false);
    }
  });

  elements.editFirstButton.addEventListener("click", () => goToSentence(0));
  elements.editPrevButton.addEventListener("click", () => goToSentence(state.currentSentenceIndex - 1));
  elements.editNextButton.addEventListener("click", () => goToSentence(state.currentSentenceIndex + 1));
  elements.editLastButton.addEventListener("click", () => goToSentence(state.sentences.length - 1));
  elements.presentPrevButton.addEventListener("click", goToPresentationPrev);
  elements.presentNextButton.addEventListener("click", goToPresentationNext);
  elements.presentView.addEventListener("click", handlePresentationClick);

  [elements.majorEditLane, elements.minorEditLane].forEach((lane) => {
    lane.addEventListener("dragover", handleLaneDragOver);
    lane.addEventListener("dragleave", handleLaneDragLeave);
    lane.addEventListener("drop", handleLaneDrop);
  });

  elements.minorPresentLane.addEventListener("dragover", handlePresentMinorDragOver);
  elements.minorPresentLane.addEventListener("drop", handlePresentMinorDrop);

  // bubble 기본 키보드 핸들러
  document.addEventListener("keydown", handleKeyboard);
  // Chrome은 Alt 메뉴 가로채기가 강해 window 캡처 단계에서 먼저 차단/처리한다.
  window.addEventListener("keydown", handlePassageShareShortcutCapture, true);
  window.addEventListener("keyup", handlePassageShareShortcutCapture, true);
  window.addEventListener("blur", () => {
    passageShareAltHeld = false;
  });
  window.addEventListener("resize", () => {
    applySettings();
    schedulePresentationFit();
    schedulePassageShareFit();
    scheduleDetailFit();
    scheduleTopicModalFit();
    adjustEditViewScale();
  });
  elements.elementCloseButton.addEventListener("click", (event) => {
    event.stopPropagation();
    hideElementDetail();
  });
  elements.elementDetailOverlay.addEventListener("click", (event) => {
    event.stopPropagation();
    if (event.target === elements.elementDetailOverlay) {
      hideElementDetail();
    }
  });
  if (elements.passageShareTopicModalClose) {
    elements.passageShareTopicModalClose.addEventListener("click", hidePassageShareTopicModal);
  }
  if (elements.passageShareTopicModal) {
    elements.passageShareTopicModal.addEventListener("click", (event) => {
      if (event.target === elements.passageShareTopicModal) {
        hidePassageShareTopicModal();
      }
    });
  }
}

function isTypingFocusTarget(element = document.activeElement) {
  if (!element) return false;
  if (element.isContentEditable) return true;
  const tag = element.tagName;
  if (tag === "TEXTAREA" || tag === "SELECT") return true;
  if (tag !== "INPUT") return false;
  // file/checkbox 등은 텍스트 입력이 아니므로 7단계 단축키를 막지 않는다.
  const type = String(element.type || "text").toLowerCase();
  return !["button", "checkbox", "radio", "file", "range", "reset", "submit", "color"].includes(type);
}

// Chrome은 Alt를 메뉴 접근키로 가로채 event.altKey가 숫자키 이벤트에서 false가 되는 경우가 있다.
// 그래서 Alt 눌림 상태를 앱이 직접 추적한다. (Edge는 대체로 event.altKey만으로도 충분)
let passageShareAltHeld = false;

function isAltKeyEvent(event) {
  return event.key === "Alt" || event.code === "AltLeft" || event.code === "AltRight";
}

function getAltDigitShortcutNumber(event) {
  // Alt 조합에서는 event.key가 특수문자/메뉴문자로 바뀌는 경우가 많아
  // 물리 키 위치(event.code)를 우선한다. (Digit3 / Numpad3 → 3)
  const code = String(event.code || "");
  const digitCodeMatch = code.match(/^(?:Digit|Numpad)([0-9])$/);
  if (digitCodeMatch) {
    const value = Number(digitCodeMatch[1]);
    return value === 0 ? 10 : value;
  }

  if (event.key >= "0" && event.key <= "9") {
    const value = Number(event.key);
    return value === 0 ? 10 : value;
  }

  return -1;
}

function suppressBrowserAltMenu(event) {
  if (typeof event.preventDefault === "function") event.preventDefault();
  if (typeof event.stopPropagation === "function") event.stopPropagation();
  if (typeof event.stopImmediatePropagation === "function") event.stopImmediatePropagation();
}

function handlePassageShareAltKeyTracking(event) {
  if (state.mode !== "passage-share") {
    passageShareAltHeld = false;
    return false;
  }
  if (!isAltKeyEvent(event)) return false;

  if (event.type === "keydown") {
    passageShareAltHeld = true;
  } else if (event.type === "keyup") {
    passageShareAltHeld = false;
  }
  // Windows Chrome 메뉴 바 활성화 차단 (Edge는 상대적으로 덜 가로챔)
  suppressBrowserAltMenu(event);
  return true;
}

function handlePassageShareAltDigitShortcut(event) {
  if (state.mode !== "passage-share") return false;
  if (event.ctrlKey || event.metaKey) return false;
  if (isAltKeyEvent(event)) return false;

  const altActive = event.altKey || passageShareAltHeld;
  if (!altActive) return false;

  const num = getAltDigitShortcutNumber(event);
  if (num < 1 || num > 10) return false;

  const targetSentenceIndex = num - 1;
  if (targetSentenceIndex >= state.sentences.length) return false;

  suppressBrowserAltMenu(event);
  togglePassageShareSentence(targetSentenceIndex);
  return true;
}

function handlePassageShareShortcutCapture(event) {
  if (handlePassageShareAltKeyTracking(event)) return;
  if (event.type === "keydown" && handlePassageShareAltDigitShortcut(event)) return;
}

function handleKeyboard(event) {
  // Alt+숫자 문장 토글은 window capture 리스너(handlePassageShareShortcutCapture)에서만 처리한다.
  // 여기서 다시 처리하면 숨김↔표시가 두 번 토글되어 키가 안 먹는 것처럼 보인다.

  const isCtrlOrCmd = event.ctrlKey || event.metaKey;
  if (isCtrlOrCmd) {
    const keyLower = event.key.toLowerCase();
    if (keyLower === "z") {
      const isInput = isTypingFocusTarget();
      if (!isInput) {
        event.preventDefault();
        if (event.shiftKey) {
          redoState();
        } else {
          undoState();
        }
        return;
      } else if (event.shiftKey) {
        event.preventDefault();
        redoState();
        return;
      }
    }
    if (keyLower === "y") {
      const isInput = isTypingFocusTarget();
      if (!isInput) {
        event.preventDefault();
        redoState();
        return;
      }
    }
  }

  if (isTypingFocusTarget()) {
    return;
  }

  if (!elements.screenOffOverlay.classList.contains("hidden")) {
    event.preventDefault();
    setScreenOff(false);
    return;
  }

  if (state.mode === "edit") {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      if (state.currentSentenceIndex < state.sentences.length - 1) {
        goToSentence(state.currentSentenceIndex + 1);
      }
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      if (state.currentSentenceIndex > 0) {
        goToSentence(state.currentSentenceIndex - 1);
      }
    }
    return;
  }

  if (state.mode === "passage-share") {
    if (elements.passageShareTopicModal && !elements.passageShareTopicModal.classList.contains("hidden")) {
      if (event.key === "Escape" || event.key === "t" || event.key === "T") {
        event.preventDefault();
        hidePassageShareTopicModal();
        return;
      }
    }

    if (event.key === "t" || event.key === "T") {
      event.preventDefault();
      togglePassageShareTopicModal();
      return;
    }

    if (event.key === "f" || event.key === "F") {
      event.preventDefault();
      togglePassageShareFullscreen();
      return;
    }
    if (state.outlineFocusSentenceIndex !== null) {
      if (event.key === "ArrowRight" && moveOutlineDescendantFocus(1)) {
        event.preventDefault();
        return;
      }
      if (event.key === "ArrowLeft" && moveOutlineDescendantFocus(-1)) {
        event.preventDefault();
        return;
      }
      if (event.key === "ArrowDown" && moveOutlineDescendantFocusWithinLevel(1)) {
        event.preventDefault();
        return;
      }
      if (event.key === "ArrowUp" && moveOutlineDescendantFocusWithinLevel(-1)) {
        event.preventDefault();
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        closeOutlineDescendantFocus();
        return;
      }
    }

    // Ctrl 키 조합은 크롬 탭 이동 등 브라우저 기본 단축키로 보장하기 위해 앱에서 가로채지 않고 즉시 반환
    if (event.ctrlKey || event.metaKey) {
      return;
    }

    if (event.key === "0") {
      event.preventDefault();
      showAllPassageShareLevels();
      return;
    }

    if ((event.key === "h" || event.key === "H") && state.passageShareMode === "outline") {
      event.preventDefault();
      if (state.selectedOutlineSentenceIndexes && state.selectedOutlineSentenceIndexes.length > 0) {
        const anyVisible = state.selectedOutlineSentenceIndexes.some(
          (idx) => !(state.hiddenPassageSentenceIndexes || []).includes(idx)
        );
        if (anyVisible) {
          hideSelectedOutlineSentences();
        } else {
          showSelectedOutlineSentences();
        }
      }
      return;
    }

    const level = Number(event.key);
    if (Number.isInteger(level) && level >= 1 && level <= state.analysisLevelCount) {
      event.preventDefault();
      togglePassageShareLevel(level);
    }
    return;
  }

  if (state.mode === "vocabulary-share") {
    if (vocabularyFeature.handleShareKey(event.key)) {
      event.preventDefault();
    }
    return;
  }

  if (state.mode !== "present") {
    return;
  }

  if (event.key === "f" || event.key === "F") {
    event.preventDefault();
    togglePresentFullscreen();
    return;
  }

  if (event.key >= "1" && event.key <= "9") {
    event.preventDefault();
    const importantSentences = state.sentences
      .map((s, idx) => ({ ...s, originalIndex: idx }))
      .filter(s => s.isImportant);
    const targetIndex = Number(event.key) - 1;
    if (importantSentences[targetIndex]) {
      goToSentence(importantSentences[targetIndex].originalIndex, 0);
    }
    return;
  }

  if (event.key === "ArrowRight" || event.key === " ") {
    event.preventDefault();
    goToPresentationNext();
  }
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    goToPresentationPrev();
  }
  if (event.key === "ArrowDown") {
    event.preventDefault();
    goToPresentationSentence(1);
  }
  if (event.key === "ArrowUp") {
    event.preventDefault();
    goToPresentationSentence(-1);
  }
  if (event.key === "Home") {
    event.preventDefault();
    goToSentence(0, 0);
  }
  if (event.key === "End") {
    event.preventDefault();
    const lastSentence = state.sentences[state.sentences.length - 1];
    goToSentence(state.sentences.length - 1, getComponentsByLane(lastSentence, "minor").length);
  }
  if (event.key === "Escape") {
    event.preventDefault();
    if (!elements.elementDetailOverlay.classList.contains("hidden")) {
      hideElementDetail();
      return;
    }
    setMode("edit");
  }
}

ensureProjectPassagesInitialized();
bindEvents();
applySettings();
updateHeaderWorkflow(state.mode);
updateProjectPassageBar();
updateDirectFileNoticeBanner();
void restoreRecentPickerHandle();
void ensureLocalServerApi();
void tryUpgradeFileToLocalhost({ userInitiated: false });

function isInternalAppDrag() {
  return Boolean(
    state.draggedComponentId ||
    state.draggedOutlineSentenceIndex !== null ||
    state.draggedVocabularyIndex !== null
  );
}

function hasExternalFiles(event) {
  if (isInternalAppDrag()) {
    return false;
  }
  const dt = event?.dataTransfer;
  if (!dt) return false;
  if (dt.items && dt.items.length > 0) {
    if (Array.from(dt.items).some((item) => item && item.kind === "file")) {
      return true;
    }
  }
  if (dt.types) {
    const types = Array.from(dt.types);
    if (types.includes("Files")) {
      return true;
    }
  }
  return Boolean(dt.files && dt.files.length > 0);
}

function setFileDropOverlayVisible(visible) {
  if (!elements.fileDropOverlay) return;
  elements.fileDropOverlay.classList.toggle("hidden", !visible);
  elements.fileDropOverlay.setAttribute("aria-hidden", visible ? "false" : "true");
}

async function computeFileSha256Hex(file) {
  try {
    if (!window.crypto?.subtle?.digest || !file) {
      return null;
    }
    const buf = await file.arrayBuffer();
    const digest = await window.crypto.subtle.digest("SHA-256", buf);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  } catch (_err) {
    return null;
  }
}

async function handleDroppedAnalysisFile({ droppedFile, handlePromise }) {
  if (!droppedFile) return;

  if (!/\.txt$/i.test(droppedFile.name || "")) {
    showSaveFeedback("⚠️ TXT 파일(.txt)만 드래그하여 불러올 수 있습니다.");
    return;
  }

  if (state.fileIoInFlight) {
    if (state.fileIoInFlight === "open" || state.fileIoInFlight === "save-as") {
      void focusOpenLocalDialogIfBusy();
      showSaveFeedback("⚠️ 이미 파일 탐색기 창이 열려 있습니다. 열려 있는 창을 먼저 완료하거나 닫아 주세요.");
    } else {
      showSaveFeedback("⏳ 이전 파일 작업을 처리하는 중입니다…");
    }
    return;
  }

  state.fileIoInFlight = "drop";
  try {
    const resultText = typeof droppedFile.text === "function"
      ? await droppedFile.text()
      : await readBlobAsText(droppedFile);

    if (!resultText.trim()) {
      const emptyMsg = "파일 내용이 비어 있습니다.";
      showSaveFeedback(`⚠️ ${emptyMsg}`);
      alert(emptyMsg);
      return;
    }

    let droppedHandle = null;
    if (handlePromise) {
      try {
        const candidate = await handlePromise;
        if (candidate && candidate.kind === "file") {
          droppedHandle = candidate;
        }
      } catch (_err) {
        droppedHandle = null;
      }
    }

    let resolvedServerFilePath = null;
    if (isLocalServerHost()) {
      const serverReady = await ensureLocalServerApi();
      if (serverReady && hasLocalServerCapability("drop-path-resolve")) {
        try {
          const sha256 = await computeFileSha256Hex(droppedFile);
          const payload = {
            fileName: droppedFile.name,
            fileSize: droppedFile.size,
            lastModified: droppedFile.lastModified
          };
          if (sha256) {
            payload.sha256 = sha256;
          } else {
            payload.content = resultText;
          }
          const res = await callLocalServerApi("/__whiteboard_api/resolve-dropped-file", payload, {
            retryOnNetworkError: true
          });
          if (res?.ok && res.resolved && typeof res.filePath === "string") {
            resolvedServerFilePath = res.filePath;
          }
        } catch (resolveErr) {
          console.warn("드래그한 TXT 원본 경로 확인 실패:", resolveErr);
        }
      }
    }

    if (hasAnyBoardContent()) {
      pushHistoryState();
    }

    saveCacheSafely(`sentence_board_file_cache_${droppedFile.name}`, resultText);
    if (!resolvedServerFilePath && droppedHandle && !isDirectFileBlocked()) {
      void rememberRecentPickerHandle(droppedHandle);
    }

    importAnalysisTxt(resultText, {
      fileName: droppedFile.name,
      fileHandle: resolvedServerFilePath ? null : droppedHandle,
      serverFilePath: resolvedServerFilePath
    });

    if (state.mode !== "input") {
      if (state.sentences.length > 0) {
        render();
        if (vocabularyFeature && typeof vocabularyFeature.renderAnalysis === "function") {
          vocabularyFeature.renderAnalysis();
        }
      } else {
        setMode("input");
      }
    }

    updateFileNameDisplay();

    if (isDirectFileBlocked()) {
      showSaveFeedback(`📄 ${droppedFile.name} 불러오기 완료 (직접 실행 차단: 저장은 .bat 실행 필요)`);
    } else if (resolvedServerFilePath) {
      showSaveFeedback(`📄 ${droppedFile.name} 불러오기 완료 (원본 직접 덮어쓰기 연결됨)`);
    } else if (droppedHandle) {
      showSaveFeedback(`📄 ${droppedFile.name} 불러오기 완료 (드래그 파일 직접 덮어쓰기 연결됨)`);
    } else {
      showSaveFeedback(`📄 ${droppedFile.name} 불러오기 완료 (최초 저장 시 1회 위치 지정 필요)`);
    }
  } catch (error) {
    console.error("드래그한 TXT 불러오기 실패:", error);
    const errMsg = error?.message || String(error);
    showSaveFeedback(`⚠️ 불러오기 실패: ${errMsg}`);
    alert(`지문을 불러오지 못했습니다: ${errMsg}`);
  } finally {
    state.fileIoInFlight = null;
  }
}

function bindExternalFileDropEvents() {
  const clearOverlay = () => {
    externalFileDragDepth = 0;
    setFileDropOverlayVisible(false);
  };

  window.addEventListener(
    "dragenter",
    (event) => {
      if (!hasExternalFiles(event)) return;
      event.preventDefault();
      externalFileDragDepth += 1;
      setFileDropOverlayVisible(true);
    },
    true
  );

  window.addEventListener(
    "dragover",
    (event) => {
      if (!hasExternalFiles(event)) return;
      event.preventDefault();
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = "copy";
      }
      setFileDropOverlayVisible(true);
    },
    true
  );

  window.addEventListener(
    "dragleave",
    (event) => {
      if (externalFileDragDepth <= 0 && !hasExternalFiles(event)) return;
      externalFileDragDepth = Math.max(0, externalFileDragDepth - 1);
      if (externalFileDragDepth === 0) {
        setFileDropOverlayVisible(false);
      }
    },
    true
  );

  window.addEventListener(
    "drop",
    (event) => {
      if (!hasExternalFiles(event)) {
        clearOverlay();
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      clearOverlay();

      // drop 핸들러의 동기 실행 턴이 끝나면 dataTransfer가 비워지므로 반드시 동기적으로 파일/핸들을 추출한다.
      const dt = event.dataTransfer;
      const items = dt?.items ? Array.from(dt.items) : [];
      const fileItem = items.find((item) => item && item.kind === "file");
      const droppedFile = fileItem?.getAsFile?.() || dt?.files?.[0] || null;
      const handlePromise =
        fileItem && typeof fileItem.getAsFileSystemHandle === "function"
          ? fileItem.getAsFileSystemHandle().catch(() => null)
          : null;

      window.focus();
      if (droppedFile) {
        void handleDroppedAnalysisFile({ droppedFile, handlePromise });
      }
    },
    true
  );

  window.addEventListener("dragend", clearOverlay, true);
  window.addEventListener("blur", clearOverlay);
}

async function probeRunningLocalServerPort() {
  const currentFilePath = decodeURIComponent(window.location.pathname || "")
    .replace(/^\/([A-Za-z]:)/, "$1")
    .replace(/\//g, "\\")
    .toLowerCase();

  const ports = [];
  for (let p = 5510; p <= 5519; p += 1) {
    ports.push(p);
  }

  const probePort = async (port) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 450);
    try {
      const response = await fetch(`http://127.0.0.1:${port}/__whiteboard_ping`, {
        signal: controller.signal,
        cache: "no-store"
      });
      if (!response.ok) return null;
      const data = await response.json();
      if (data?.app !== "english-visualization-board" || typeof data.root !== "string") {
        return null;
      }
      const serverRoot = data.root.replace(/\//g, "\\").toLowerCase();
      if (currentFilePath && !currentFilePath.startsWith(serverRoot)) {
        return null;
      }
      return port;
    } catch (_err) {
      return null;
    } finally {
      clearTimeout(timer);
    }
  };

  const results = await Promise.all(ports.map((port) => probePort(port)));
  return results.find((port) => Number.isInteger(port)) || null;
}

async function tryUpgradeFileToLocalhost({ userInitiated = false } = {}) {
  if (window.location.protocol !== "file:") {
    return;
  }
  if (!userInitiated && hasAnyBoardContent()) {
    return;
  }

  const port = await probeRunningLocalServerPort();
  if (port) {
    if (!userInitiated && hasAnyBoardContent()) {
      return;
    }
    if (userInitiated && hasAnyBoardContent()) {
      const proceed = confirm(
        "로컬 실행기 서버가 감지되었습니다. 로컬 서버 주소로 이동하면 현재 화면의 미저장 내용은 초기화됩니다. 이동하시겠습니까?"
      );
      if (!proceed) return;
    }
    window.location.replace(`http://127.0.0.1:${port}/`);
    return;
  }

  if (userInitiated) {
    alert(
      "실행 중인 로컬 서버를 찾지 못했습니다. 폴더의 [영어시각화보드_실행.bat] 파일을 더블클릭해 먼저 실행해 주세요."
    );
  }
  updateDirectFileNoticeBanner();
}

function bindWindowFocusSync() {
  const syncOnFocus = () => {
    const now = Date.now();
    if (now - lastFocusServerSyncAt < 2500) {
      return;
    }
    lastFocusServerSyncAt = now;

    if (isLocalServerHost() && !state.fileIoInFlight) {
      void ensureLocalServerApi({ forceRefresh: true });
    } else if (window.location.protocol === "file:" && !hasAnyBoardContent()) {
      void tryUpgradeFileToLocalhost({ userInitiated: false });
    }
  };

  window.addEventListener("focus", syncOnFocus);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      syncOnFocus();
    }
  });
}

function showElementDetail(component) {
  elements.elementDetailOverlay.classList.remove("hidden");
  elements.elementDetailRole.textContent = ROLE_BY_VALUE[component.role]?.label || "성분";
  elements.elementDetailRole.style.backgroundColor = COMPONENT_PALETTE[component.role] || "var(--color-primary)";

  elements.elementDetailText.innerHTML = "";
  const containerDiv = document.createElement("div");
  containerDiv.className = "detail-text-container";

  const lineDiv = document.createElement("div");
  lineDiv.className = "detail-text-line";
  lineDiv.textContent = component.text.trim();
  containerDiv.appendChild(lineDiv);

  elements.elementDetailText.appendChild(containerDiv);

  scheduleDetailFit();
}

function hideElementDetail() {
  elements.elementDetailOverlay.classList.add("hidden");
}

function scheduleDetailFit() {
  let pass = 0;
  const runPass = () => {
    adjustDetailFontSize();
    pass += 1;
    if (pass < 5) {
      requestAnimationFrame(runPass);
    }
  };
  requestAnimationFrame(runPass);
}

function adjustDetailFontSize() {
  if (elements.elementDetailOverlay.classList.contains("hidden")) {
    return;
  }

  // Clear previous inline style to get the natural stylesheet-defined size
  elements.elementDetailText.style.removeProperty("font-size");

  const container = elements.elementDetailText.querySelector(".detail-text-container");
  if (!container) {
    return;
  }

  // Measure bounds at the clean stylesheet font size
  const bounds = container.getBoundingClientRect();
  if (!bounds.width || !bounds.height) {
    return;
  }

  const maxWidth = window.innerWidth - 120;
  const maxHeight = window.innerHeight - 200;
  const style = window.getComputedStyle(elements.elementDetailText);
  const currentSize = parseFloat(style.fontSize) || 64;

  const widthRatio = maxWidth / bounds.width;
  const heightRatio = maxHeight / bounds.height;
  const ratio = Math.min(widthRatio, heightRatio);

  // Scale both up and down to fit the screen bounds perfectly
  const nextSize = Math.max(16, Math.floor(currentSize * ratio * 0.98));
  elements.elementDetailText.style.setProperty("font-size", `${nextSize}px`, "important");
}
