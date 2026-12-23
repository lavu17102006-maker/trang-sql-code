import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import initSqlJs from 'sql.js';
import sqlWasmUrl from 'sql.js/dist/sql-wasm.wasm?url';
import {
  AudioLines,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  Code2,
  Database,
  Disc3,
  ListMusic,
  Play,
  Plus,
  RotateCcw,
  Search,
  Table2,
  Terminal,
  WandSparkles,
  X,
} from 'lucide-react';
import './styles.css';

const seedSql = `CREATE TABLE trang.nghe_si (
  id INTEGER PRIMARY KEY,
  ten TEXT NOT NULL,
  quoc_gia TEXT,
  nam_hoat_dong INTEGER
);
CREATE TABLE trang.album (
  id INTEGER PRIMARY KEY,
  ten TEXT NOT NULL,
  nghe_si_id INTEGER REFERENCES nghe_si(id),
  nam_phat_hanh INTEGER,
  the_loai TEXT
);
CREATE TABLE trang.bai_hat (
  id INTEGER PRIMARY KEY,
  ten TEXT NOT NULL,
  album_id INTEGER REFERENCES album(id),
  thoi_luong_giay INTEGER,
  luot_nghe INTEGER DEFAULT 0
);
CREATE TABLE trang.playlist (
  id INTEGER PRIMARY KEY,
  ten TEXT NOT NULL,
  mo_ta TEXT
);
CREATE TABLE trang.playlist_bai_hat (
  playlist_id INTEGER REFERENCES playlist(id),
  bai_hat_id INTEGER REFERENCES bai_hat(id),
  thu_tu INTEGER,
  PRIMARY KEY (playlist_id, bai_hat_id)
);

INSERT INTO trang.nghe_si VALUES
  (1, 'Vũ.', 'Việt Nam', 2016),
  (2, 'Hà Anh Tuấn', 'Việt Nam', 2006),
  (3, 'Mỹ Anh', 'Việt Nam', 2020),
  (4, 'Da LAB', 'Việt Nam', 2007),
  (5, 'Ngọt', 'Việt Nam', 2013);
INSERT INTO trang.album VALUES
  (1, 'Bảo tàng của nuối tiếc', 1, 2023, 'Indie pop'),
  (2, 'Portraits', 2, 2020, 'Pop'),
  (3, 'Em', 3, 2022, 'R&B'),
  (4, 'Một nhà', 4, 2015, 'Hip-hop'),
  (5, '3', 5, 2019, 'Indie rock');
INSERT INTO trang.bai_hat VALUES
  (1, 'Bước qua mùa cô đơn', 1, 265, 1842500),
  (2, 'Bước qua nhau', 1, 242, 3120800),
  (3, 'Tháng tư là lời nói dối của em', 2, 298, 5264100),
  (4, 'Cô gái và cây dương cầm', 2, 281, 2140300),
  (5, 'Yên', 3, 219, 897400),
  (6, 'Real Love', 3, 194, 1236800),
  (7, 'Một nhà', 4, 238, 6489200),
  (8, 'Thanh xuân', 4, 252, 4021500),
  (9, 'Em dạo này', 5, 232, 3587400),
  (10, 'Cho tôi đi theo', 5, 207, 1765300);
INSERT INTO trang.playlist VALUES
  (1, 'Nhạc Việt ngày mưa', 'Giai điệu cho một chiều chậm'),
  (2, 'Indie Việt', 'Những thanh âm độc lập');
INSERT INTO trang.playlist_bai_hat VALUES
  (1, 1, 1), (1, 3, 2), (1, 5, 3), (1, 9, 4),
  (2, 1, 1), (2, 2, 2), (2, 9, 3), (2, 10, 4);`;

const starterQueries = [
  {
    label: 'Bài hát phổ biến',
    icon: AudioLines,
    sql: `SELECT b.ten AS bai_hat, n.ten AS nghe_si, b.luot_nghe
FROM trang.bai_hat b
JOIN trang.album a ON a.id = b.album_id
JOIN trang.nghe_si n ON n.id = a.nghe_si_id
ORDER BY b.luot_nghe DESC
LIMIT 5;`,
  },
  {
    label: 'Thống kê nghệ sĩ',
    icon: Disc3,
    sql: `SELECT n.ten AS nghe_si, COUNT(b.id) AS so_bai_hat,
       SUM(b.luot_nghe) AS tong_luot_nghe
FROM trang.nghe_si n
JOIN trang.album a ON a.nghe_si_id = n.id
JOIN trang.bai_hat b ON b.album_id = a.id
GROUP BY n.id
ORDER BY tong_luot_nghe DESC;`,
  },
  {
    label: 'Danh sách playlist',
    icon: ListMusic,
    sql: `SELECT p.ten AS playlist, COUNT(pb.bai_hat_id) AS so_bai_hat
FROM trang.playlist p
LEFT JOIN trang.playlist_bai_hat pb ON pb.playlist_id = p.id
GROUP BY p.id;`,
  },
];

const tableInfo = [
  { name: 'nghe_si', description: 'Thông tin nghệ sĩ', icon: Disc3 },
  { name: 'album', description: 'Album & thể loại', icon: Database },
  { name: 'bai_hat', description: 'Bài hát & lượt nghe', icon: AudioLines },
  { name: 'playlist', description: 'Bộ sưu tập', icon: ListMusic },
  { name: 'playlist_bai_hat', description: 'Bài hát trong playlist', icon: Table2 },
];

function App() {
  const [db, setDb] = useState(null);
  const [sql, setSql] = useState(starterQueries[0].sql);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [activeQuery, setActiveQuery] = useState(starterQueries[0].label);
  const [running, setRunning] = useState(false);
  const editorRef = useRef(null);

  useEffect(() => {
    let isMounted = true;
    initSqlJs({ locateFile: () => sqlWasmUrl })
      .then((SQL) => {
        const database = new SQL.Database();
        database.run("ATTACH DATABASE ':memory:' AS trang;");
        database.run(seedSql);
        if (isMounted) setDb(database);
        else database.close();
      })
      .catch((loadError) => setError(`Không thể khởi tạo SQLite: ${loadError.message}`));
    return () => {
      isMounted = false;
    };
  }, []);

  function runQuery() {
    if (!db || running) return;
    setRunning(true);
    setError('');
    setResult(null);
    try {
      const output = db.exec(sql);
      const rows = output.flatMap((set) =>
        set.values.map((values) => Object.fromEntries(set.columns.map((column, index) => [column, values[index]]))),
      );
      const columns = [...new Set(output.flatMap((set) => set.columns))];
      setResult({ rows, columns, affected: rows.length });
    } catch (queryError) {
      setError(queryError.message);
    } finally {
      setRunning(false);
    }
  }

  function chooseQuery(query) {
    setSql(query.sql);
    setActiveQuery(query.label);
    setError('');
  }

  function useTable(name) {
    setSql(`SELECT *\nFROM trang.${name}\nLIMIT 100;`);
    setActiveQuery('Truy vấn mới');
    setError('');
    editorRef.current?.focus();
  }

  function onEditorKeyDown(event) {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      runQuery();
    }
    if (event.key === 'Tab') {
      event.preventDefault();
      const start = event.currentTarget.selectionStart;
      const end = event.currentTarget.selectionEnd;
      const next = `${sql.slice(0, start)}  ${sql.slice(end)}`;
      setSql(next);
      requestAnimationFrame(() => {
        event.currentTarget.selectionStart = event.currentTarget.selectionEnd = start + 2;
      });
    }
  }

  function resetDatabase() {
    if (!db) return;
    db.close();
    initSqlJs({ locateFile: () => sqlWasmUrl }).then((SQL) => {
      const database = new SQL.Database();
      database.run("ATTACH DATABASE ':memory:' AS trang;");
      database.run(seedSql);
      setDb(database);
      setResult(null);
      setError('');
    });
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#home" aria-label="Trang SQL Studio">
          <span className="brand-mark"><AudioLines size={20} strokeWidth={2.2} /></span>
          <span className="brand-name">trang<span>.</span><small>SQL STUDIO</small></span>
        </a>
        <div className="workspace-label">KHÔNG GIAN LÀM VIỆC</div>
        <button className="workspace-switch">
          <span className="workspace-avatar">T</span>
          <span className="workspace-copy"><strong>Thư viện âm nhạc</strong><small>Cá nhân</small></span>
          <ChevronDown size={15} />
        </button>
        <div className="nav-caption">CƠ SỞ DỮ LIỆU</div>
        <button className="database-nav active"><Database size={16} /><span>trang</span><span className="live-dot" /></button>
        <div className="tables-heading"><span>BẢNG</span><span>5</span></div>
        <div className="table-list">
          {tableInfo.map(({ name, description, icon: Icon }) => (
            <button className="table-nav" key={name} onClick={() => useTable(name)} title={`Mở bảng ${name}`}>
              <Icon size={15} /><span className="table-nav-copy"><strong>{name}</strong><small>{description}</small></span>
            </button>
          ))}
        </div>
        <div className="sidebar-bottom">
          <div className="storage-status"><span className="status-icon"><Check size={13} /></span><span><strong>SQLite sẵn sàng</strong><small>Chạy riêng trên thiết bị này</small></span></div>
          <button className="help-link"><CircleHelp size={15} /> Hướng dẫn SQL <span>↗</span></button>
        </div>
      </aside>

      <section className="main-area">
        <header className="topbar">
          <div className="breadcrumbs"><span>Cơ sở dữ liệu</span><span className="crumb-slash">/</span><strong>trang</strong><span className="crumb-slash">/</span><span>Trình truy vấn</span></div>
          <div className="topbar-actions"><span className="privacy-tag"><span /> DỮ LIỆU CÔ LẬP</span><button className="avatar" title="Tài khoản">L</button></div>
        </header>
        <div className="content-area">
          <div className="page-heading">
            <div><div className="eyebrow"><span className="eyebrow-line" /> KHÔNG GIAN TRUY VẤN</div><h1>Trình truy vấn<span>.</span></h1><p>Khám phá thư viện âm nhạc bằng SQL.</p></div>
            <button className="reset-button" onClick={resetDatabase} disabled={!db}><RotateCcw size={15} /> Đặt lại dữ liệu</button>
          </div>
          <section className="query-section">
            <div className="section-topline"><div className="section-title"><Terminal size={16} /><h2>Trình soạn thảo</h2><span className="engine-chip">SQLite</span></div><span className="shortcut"><kbd>Ctrl</kbd><span>+</span><kbd>Enter</kbd><span>để chạy</span></span></div>
            <div className="editor-frame">
              <div className="editor-gutter" aria-hidden="true">{sql.split('\n').map((_, index) => <span key={index}>{String(index + 1).padStart(2, '0')}</span>)}</div>
              <textarea
                ref={editorRef}
                aria-label="Trình soạn thảo SQL"
                spellCheck="false"
                value={sql}
                onChange={(event) => { setSql(event.target.value); setActiveQuery('Truy vấn mới'); }}
                onKeyDown={onEditorKeyDown}
              />
              <div className="editor-language">SQL</div>
            </div>
            <div className="editor-toolbar"><div className="query-label"><span className="query-label-dot" />{activeQuery}</div><div className="editor-actions"><button className="icon-button" title="Xóa nội dung" onClick={() => { setSql(''); setActiveQuery('Truy vấn mới'); }}><X size={16} /></button><button className="new-query" onClick={() => { setSql(''); setActiveQuery('Truy vấn mới'); }}><Plus size={15} /> Truy vấn mới</button><button className="run-button" onClick={runQuery} disabled={!db || running}><Play size={14} fill="currentColor" />{running ? 'Đang chạy' : db ? 'Chạy truy vấn' : 'Đang kết nối'}</button></div></div>
          </section>

          <section className="results-section">
            <div className="results-heading"><div className="results-title"><Table2 size={16} /><h2>Kết quả</h2>{result && <span className="row-count">{result.affected} dòng</span>}</div><div className="results-meta"><Clock3 size={13} /><span>{error ? 'Truy vấn thất bại' : result ? 'Hoàn tất' : 'Chưa có kết quả'}</span></div></div>
            <div className={`result-panel ${error ? 'has-error' : ''}`}>
              {error ? <div className="error-state"><span className="error-mark">!</span><div><strong>Không thể chạy truy vấn</strong><p>{error}</p></div></div> : result ? result.columns.length ? <div className="table-scroll"><table><thead><tr>{result.columns.map((column) => <th key={column}>{column}</th>)}</tr></thead><tbody>{result.rows.length ? result.rows.map((row, rowIndex) => <tr key={rowIndex}>{result.columns.map((column) => <td key={column}>{row[column] === null ? <span className="null-value">NULL</span> : String(row[column])}</td>)}</tr>) : <tr><td className="empty-rows" colSpan={result.columns.length}>Truy vấn thành công, không có dòng dữ liệu.</td></tr>}</tbody></table></div> : <div className="success-state"><span className="success-mark"><Check size={15} /></span><div><strong>Truy vấn thực thi thành công</strong><p>Lệnh đã chạy nhưng không trả về bảng dữ liệu.</p></div></div> : <div className="empty-state"><span className="empty-icon"><Search size={18} /></span><strong>Kết quả sẽ xuất hiện ở đây</strong><p>Chạy một truy vấn hoặc chọn gợi ý bên dưới để bắt đầu.</p></div>}
            </div>
          </section>

          <section className="examples-section"><div className="examples-heading"><div><WandSparkles size={15} /><h2>Bắt đầu nhanh</h2></div><span>CHỌN ĐỂ DÙNG</span></div><div className="example-list">{starterQueries.map(({ label, icon: Icon, sql: sample }) => <button className={`example-item ${activeQuery === label ? 'selected' : ''}`} key={label} onClick={() => chooseQuery({ label, sql: sample })}><span className="example-icon"><Icon size={16} /></span><span className="example-copy"><strong>{label}</strong><small>{sample.split('\n')[0].replace(/\s+/g, ' ').slice(0, 54)}</small></span><Code2 className="example-arrow" size={15} /></button>)}</div></section>
          <footer className="page-footer"><span><span className="footer-pulse" /> SQLite chạy trong trình duyệt</span><span>Thử nghiệm an toàn · Tải lại để khôi phục dữ liệu mẫu</span></footer>
        </div>
      </section>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
