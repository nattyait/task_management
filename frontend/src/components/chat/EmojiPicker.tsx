interface Props {
  onSelect: (emoji: string) => void
  onClose: () => void
}

const EMOJI_ROWS = [
  ['😊', '😂', '🥰', '😍', '🤩', '😎', '🥺', '😭'],
  ['😤', '🤔', '😅', '🙈', '😆', '🤣', '😇', '🥳'],
  ['👍', '👎', '👏', '🙏', '💪', '✌️', '🤝', '🫶'],
  ['❤️', '🔥', '✅', '⭐', '💯', '🎉', '🚀', '💡'],
  ['📋', '📌', '📅', '📝', '🔔', '⚠️', '💼', '📊'],
  ['🏆', '🎯', '✨', '💫', '🌟', '👑', '🫡', '🫠'],
]

export default function EmojiPicker({ onSelect, onClose }: Props) {
  return (
    <>
      <div className="fixed inset-0 z-30" onClick={onClose} />
      <div className="absolute bottom-14 left-0 z-40 bg-white rounded-2xl shadow-xl border border-gray-100 p-3 w-72">
        <div className="absolute -bottom-1.5 left-4 w-3 h-3 bg-white border-r border-b border-gray-100 rotate-45" />
        <p className="text-xs font-semibold text-gray-400 mb-2 px-1">สติ๊กเกอร์</p>
        <div className="space-y-1">
          {EMOJI_ROWS.map((row, ri) => (
            <div key={ri} className="flex gap-1">
              {row.map(emoji => (
                <button
                  key={emoji}
                  onClick={() => { onSelect(emoji); onClose() }}
                  className="flex-1 text-3xl py-1.5 rounded-xl hover:bg-blue-50 active:scale-90 transition-all leading-none"
                >
                  {emoji}
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
