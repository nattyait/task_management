users_data = [
  # ── บริหาร ──────────────────────────────────────────────
  { name: "ดร.สมชาย วงศ์บัณฑิต",    position: "กรรมการผู้จัดการใหญ่",       department: "บริหาร",             division: nil },
  { name: "คุณวิไล อุดมทรัพย์",      position: "รองกรรมการผู้จัดการใหญ่",    department: "บริหาร",             division: nil },

  # ── ฝ่ายปฏิบัติการ ──────────────────────────────────────
  { name: "คุณวรรณา ศรีสุข",         position: "ผู้จัดการฝ่าย",              department: "ฝ่ายปฏิบัติการ",    division: "แผนกสินเชื่อ" },
  { name: "คุณนัท พัฒนากุล",         position: "เจ้าหน้าที่อาวุโส",          department: "ฝ่ายปฏิบัติการ",    division: "แผนกสินเชื่อ" },
  { name: "คุณสุดา รัตนมงคล",        position: "เจ้าหน้าที่สินเชื่อ",        department: "ฝ่ายปฏิบัติการ",    division: "แผนกสินเชื่อ" },
  { name: "คุณวิชัย ประดิษฐ์ผล",     position: "ผู้จัดการแผนก",              department: "ฝ่ายปฏิบัติการ",    division: "แผนกบัญชี" },
  { name: "คุณพรรณี ใจดีงาม",        position: "นักบัญชีอาวุโส",             department: "ฝ่ายปฏิบัติการ",    division: "แผนกบัญชี" },
  { name: "คุณอภิชาต สมบูรณ์ชัย",    position: "นักบัญชี",                   department: "ฝ่ายปฏิบัติการ",    division: "แผนกบัญชี" },

  # ── ฝ่ายเทคโนโลยี ───────────────────────────────────────
  { name: "คุณธนัช ดิจิทัลแมน",      position: "ผู้จัดการฝ่าย",              department: "ฝ่ายเทคโนโลยี",     division: "แผนกพัฒนาระบบ" },
  { name: "คุณนภัส โค้ดดิ้งดี",      position: "นักพัฒนาอาวุโส",             department: "ฝ่ายเทคโนโลยี",     division: "แผนกพัฒนาระบบ" },
  { name: "คุณกฤษฎา ซิสเต็มแมน",     position: "ผู้ดูแลระบบ",                department: "ฝ่ายเทคโนโลยี",     division: "แผนกโครงสร้างพื้นฐาน" },
  { name: "คุณอัจฉรา เน็ตเวิร์คดี",  position: "วิศวกรเครือข่าย",            department: "ฝ่ายเทคโนโลยี",     division: "แผนกโครงสร้างพื้นฐาน" },
]

users_data.each do |u|
  user = User.find_or_create_by!(name: u[:name]) { |r| r.assign_attributes(u) }
  user.update!(department: u[:department], division: u[:division], position: u[:position])
end

puts "Seeded #{User.count} users:"
User.all.each { |u| puts "  [#{u.id}] #{u.name} — #{u.department} / #{u.division}" }
