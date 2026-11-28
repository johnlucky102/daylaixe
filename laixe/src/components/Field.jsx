// Wrapper cho input có nhãn, lỗi, hỗ trợ input/select/textarea

export default function Field({
  label,
  type = 'text',
  value,
  onChange,
  onBlur,
  error,
  required,
  disabled,
  placeholder,
  children, // cho select: các option
  rows = 3, // cho textarea
  className = '',
  inputClassName = '',
  ...props
}) {
  const id = props.id || label?.toLowerCase().replace(/\s+/g, '-')
  const describedBy = error ? `${id}-error` : undefined

  // Render nội dung input/select/textarea
  // onChange trả về value (string) thay vì event để dễ dùng
  const handleChange = (e) => {
    onChange?.(e.target.value)
  }

  const baseProps = {
    id,
    value,
    onChange: handleChange,
    onBlur,
    disabled,
    'aria-describedby': describedBy,
    'aria-invalid': !!error,
    'aria-required': required,
    className: `input-field ${inputClassName}`,
    placeholder,
    ...props,
  }

  const renderInput = () => {
    if (children) {
      // select
      return (
        <select {...baseProps}>
          {children}
        </select>
      )
    }

    if (type === 'textarea') {
      return (
        <textarea {...baseProps} rows={rows} />
      )
    }

    return <input {...baseProps} type={type} />
  }

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label htmlFor={id} className="label flex items-center gap-1">
          {label}
          {required && <span className="text-danger" aria-hidden="true">*</span>}
        </label>
      )}
      {renderInput()}
      {error && (
        <p id={`${id}-error`} className="error-text" role="alert">{error}</p>
      )}
    </div>
  )
}