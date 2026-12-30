" Rex remote preview support:
" - Opens localhost preview URLs on the Rex client via `rex open` (auto-forwards localhost).
" - Tracks forwarded ports and closes their Rex forward blocks when the preview server stops,
"   because `rex open` forwards persist in the session after the local server exits.

let s:rex_managed_browserfunc = 0
let s:rex_ports = {}

function! mkdp#rex#is_enabled() abort
  let l:opt = get(g:, 'mkdp_rex_enable', 'auto')
  if l:opt is# 0 || l:opt is# '0' || l:opt is# v:false
    return 0
  endif
  if !executable('rex')
    return 0
  endif
  if l:opt is# 1 || l:opt is# '1' || l:opt is# v:true
    return 1
  endif
  " 'auto': enable inside Rex terminals unless the user configured a custom opener
  let l:has_custom_func = !empty(get(g:, 'mkdp_browserfunc', '')) && !s:rex_managed_browserfunc
  if l:has_custom_func || !empty(get(g:, 'mkdp_browser', ''))
    return 0
  endif
  return !empty($REX_BLOCK) || $BROWSER ==# 'rex-open'
endfunction

function! mkdp#rex#sync_browserfunc() abort
  if mkdp#rex#is_enabled()
    if empty(get(g:, 'mkdp_browserfunc', ''))
      let g:mkdp_browserfunc = 'mkdp#rex#open_browser'
      let s:rex_managed_browserfunc = 1
    endif
  elseif s:rex_managed_browserfunc && get(g:, 'mkdp_browserfunc', '') ==# 'mkdp#rex#open_browser'
    let g:mkdp_browserfunc = ''
    let s:rex_managed_browserfunc = 0
  endif
endfunction

function! s:extract_port(url) abort
  return matchstr(a:url, '://[^/?]*:\zs\d\+\ze\(/\|?\|$\)')
endfunction

function! s:report_open_error(code, stderr_lines) abort
  let l:msg = filter(copy(a:stderr_lines), '!empty(v:val)')
  if empty(l:msg)
    call mkdp#util#echo_messages('Error', '[markdown-preview.nvim]: rex open failed (exit ' . a:code . ')')
  else
    call mkdp#util#echo_messages('Error', '[markdown-preview.nvim]: rex open failed: ' . join(l:msg, ' | '))
  endif
endfunction

function! mkdp#rex#open_browser(url) abort
  let l:port = s:extract_port(a:url)
  if !empty(l:port)
    let s:rex_ports[l:port] = 1
  endif

  let l:cmd = ['rex', 'open']
  let l:client = get(g:, 'mkdp_rex_client', '')
  if !empty(l:client)
    call extend(l:cmd, ['-C', l:client])
  endif
  call add(l:cmd, a:url)

  let l:stderr = []
  if has('nvim')
    let l:job = jobstart(l:cmd, {
          \ 'stderr_buffered': 1,
          \ 'on_stderr': {_, data, __ -> extend(l:stderr, data)},
          \ 'on_exit': {_, code, __ -> code !=# 0 ? s:report_open_error(code, l:stderr) : 0},
          \ })
    if l:job <= 0
      call mkdp#util#echo_messages('Error', '[markdown-preview.nvim]: failed to start rex open')
    endif
  else
    call job_start(l:cmd, {
          \ 'err_mode': 'nl',
          \ 'err_cb': {_, msg -> add(l:stderr, msg)},
          \ 'exit_cb': {_, code -> code !=# 0 ? s:report_open_error(code, l:stderr) : 0},
          \ })
  endif
endfunction

function! mkdp#rex#close_forwards() abort
  if empty(s:rex_ports) || !executable('rex')
    return
  endif

  let l:ports = copy(s:rex_ports)
  let s:rex_ports = {}

  " Redirect stderr because `rex fwd ls --json` prints "No forwards." to stderr when empty.
  let l:raw = system('rex fwd ls --json 2>/dev/null')
  if v:shell_error !=# 0 || empty(l:raw)
    return
  endif

  try
    let l:data = json_decode(l:raw)
  catch /.*/
    return
  endtry

  let l:forwards = get(l:data, 'forwards', [])
  if type(l:forwards) !=# v:t_list || empty(l:forwards)
    return
  endif

  let l:ids = []
  for l:fwd in l:forwards
    if get(l:fwd, 'direction', '') !=# 'local'
      continue
    endif
    let l:connect = get(l:fwd, 'connect', '')
    let l:id = get(l:fwd, 'block_id', '')
    if empty(l:id)
      continue
    endif
    for l:port in keys(l:ports)
      if l:connect ==# 'localhost:' . l:port || l:connect ==# '127.0.0.1:' . l:port
        call add(l:ids, l:id)
        break
      endif
    endfor
  endfor

  if !empty(l:ids)
    let l:args = map(l:ids, 'shellescape(v:val)')
    call system('rex fwd close ' . join(l:args, ' ') . ' 2>/dev/null')
  endif
endfunction
