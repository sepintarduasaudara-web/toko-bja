/* TOKO BJA - Ikon Material Symbols sesuai desain Stitch */
'use strict';
/* Nama pendek lama -> nama ikon */
const IKON = { home: 'home', atm: 'atm', toko: 'storefront', list: 'receipt_long', plus: 'add', minus: 'remove', print: 'print', user: 'person', chart: 'monitoring', box: 'inventory_2', gear: 'tune', swap: 'swap_horiz', bell: 'notifications', back: 'arrow_back', search: 'search', cash: 'payments', send: 'send_money', phone: 'account_balance_wallet', bolt: 'bolt', copy: 'content_copy', pen: 'edit', image: 'image', card: 'account_balance', folder: 'folder', warn: 'warning', lock: 'point_of_sale', qr: 'qr_code_2', moon: 'dark_mode', out: 'logout', key: 'key', sync: 'sync' };
/* Hanya ikon di daftar ini yang diunduh dari Google Fonts. Setelah menambah, jalankan uji/buat-css.js. */
const DAFTAR_IKON = Object.values(IKON).concat('add_circle apps check_circle edit_note filter_list info mail pending_actions picture_as_pdf receipt save savings smartphone store table_view task_alt trending_up upload_file verified_user calendar_month school close chevron_right history location_city download delete category bar_chart menu_book photo_camera water_drop battery_charging_full music_note sell approval description camping style hourglass_empty database backup'.split(' '));
const ms = (n, kelas = '', isi) => `<span class="material-symbols-outlined ${kelas}" aria-hidden="true"${isi ? ' style="font-variation-settings:\'FILL\' 1"' : ''}>${n}</span>`;
const ik = (n, s = 20) => `<span class="material-symbols-outlined" aria-hidden="true" style="font-size:${s}px">${IKON[n] || n}</span>`;
