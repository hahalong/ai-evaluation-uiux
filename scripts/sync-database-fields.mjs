// Generate the field mirror from the actual DDL in an isolated database.
import fs from 'node:fs';
const { PGlite } = await import(process.env.PGLITE_MODULE || '@electric-sql/pglite');
const base = new URL('../docs/development-baseline/database/', import.meta.url);
const catalog = JSON.parse(fs.readFileSync(new URL('catalog.json', base), 'utf8'));
const db = new PGlite();
const common = {
  id: { description: '系统主键' },
  project_id: { description: '项目隔离', ref: 'policy.project' },
  created_at: { description: '服务端创建时间' },
  row_version: { description: '乐观版本' },
};
const quote = value => /[",\r\n]/.test(String(value)) ? '"' + String(value).replaceAll('"', '""') + '"' : String(value);
try {
  await db.exec(fs.readFileSync(new URL('schema.sql', base), 'utf8'));
  const rows = [['表', '写入模块', '字段', '类型', '可空', '默认', '引用', '含义']];
  for (const table of catalog) {
    const physical = (await db.query(`
      SELECT a.attname AS name, format_type(a.atttypid,a.atttypmod) AS type,
             NOT a.attnotnull AS nullable, pg_get_expr(d.adbin,d.adrelid) AS default_expr
      FROM pg_attribute a
      LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
      WHERE a.attrelid=$1::regclass AND a.attnum>0 AND NOT a.attisdropped
      ORDER BY a.attnum`, [table.name])).rows;
    const declared = new Map(table.columns.map(column => [column.name, column]));
    for (const column of physical) {
      const meaning = declared.get(column.name) || common[column.name];
      if (!meaning) throw new Error(`Undocumented physical column: ${table.name}.${column.name}`);
      rows.push([table.name, table.owner, column.name, column.type, column.nullable ? 'True' : 'False',
        column.default_expr ?? (column.nullable ? 'NULL' : '无，调用方必须提供'), meaning.ref || '', meaning.description]);
      declared.delete(column.name);
    }
    if (declared.size) throw new Error(`Catalog fields missing from DDL: ${table.name}: ${[...declared.keys()]}`);
  }
  const csv = '\ufeff' + rows.map(row => row.map(quote).join(',')).join('\n') + '\n';
  fs.writeFileSync(new URL('fields.csv', base), csv);
  console.log(JSON.stringify({ tables: catalog.length, fields: rows.length - 1, source: 'schema.sql physical metadata + catalog.json descriptions' }));
} finally {
  await db.close();
}
