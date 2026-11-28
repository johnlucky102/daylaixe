// Xuất CSV với BOM UTF-8 để Excel đọc đúng tiếng Việt

// Escape giá trị cho CSV: bọc trong dấu nháy kép, escape dấu nháy kép bên trong
function escapeCsvValue(val) {
  if (val === undefined || val === null) return ''
  const str = String(val)
  // Nếu chứa dấu phẩy, dấu nháy, xuống dòng -> bọc trong ""
  if (/[",\n]/.test(str)) {
    return '"' + str.replace(/"/g, '""') + '"'
  }
  return str
}

// Chuyển mảng object thành CSV string
export function toCSV(rows, columns) {
  // columns: [{ key: 'field', header: 'Tên cột' }]
  const header = columns.map(c => escapeCsvValue(c.header)).join(',')
  const dataRows = rows.map(row =>
    columns.map(c => escapeCsvValue(row[c.key])).join(',')
  )
  // Thêm BOM UTF-8 (\uFEFF) ở đầu
  return '\uFEFF' + [header, ...dataRows].join('\n')
}

// Tải file CSV
export function downloadCSV(filename, csvContent) {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}