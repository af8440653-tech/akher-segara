import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { FileTransfer } from '@capacitor/file-transfer';
import { FileOpener } from '@capgo/capacitor-file-opener';

const REPOSITORY = 'af8440653-tech/akher-segara';
const RELEASES_API = `https://api.github.com/repos/${REPOSITORY}/releases/latest`;
const APK_ASSET_NAME = 'akher-segara.apk';
const SHA_ASSET_NAME = 'akher-segara.apk.sha256';
let latestRelease = null;
let updateBusy = false;

function byId(id) { return document.getElementById(id); }

function setStatus(message, kind = 'info') {
  const el = byId('akher-update-status');
  if (!el) return;
  el.textContent = message;
  el.dataset.kind = kind;
}

function addUpdateCard() {
  if (!Capacitor.isNativePlatform() || byId('akher-update-card')) return;
  const modal = byId('settings-modal');
  const content = modal?.firstElementChild;
  if (!content) return;
  const card = document.createElement('section');
  card.id = 'akher-update-card';
  card.className = 'p-3 rounded-2xl border border-[#DCE7E1] bg-[#F8FBF9] space-y-2';
  const title = document.createElement('div');
  title.className = 'text-sm font-bold text-[#0F4C3A]';
  title.textContent = 'تحديثات التطبيق';
  const status = document.createElement('p');
  status.id = 'akher-update-status';
  status.className = 'text-xs text-[#5A6E65]';
  status.textContent = 'جاري التحقق من وجود إصدار أحدث...';
  const button = document.createElement('button');
  button.id = 'akher-update-button';
  button.type = 'button';
  button.className = 'w-full py-2.5 rounded-xl app-gradient text-white text-xs font-bold';
  button.textContent = 'التحقق من التحديثات';
  button.addEventListener('click', () => checkForUpdate(true));
  card.append(title, status, button);
  const support = content.querySelector('.p-3.rounded-2xl.bg-\\[\\#F3F7F4\\]');
  if (support) content.insertBefore(card, support);
  else content.append(card);
}

function readReleaseMetadata(body = '') {
  const values = {};
  for (const line of body.split(/\r?\n/)) {
    const match = line.match(/^AKHER_([A-Z_]+)=(.*)$/);
    if (match) values[match[1]] = match[2].trim();
  }
  return values;
}

async function checkForUpdate(showToast = false) {
  if (!Capacitor.isNativePlatform()) return;
  addUpdateCard();
  const button = byId('akher-update-button');
  if (button) button.disabled = true;
  setStatus('بنتحقق من آخر إصدار رسمي...', 'info');
  try {
    const response = await fetch(RELEASES_API, {
      headers: { Accept: 'application/vnd.github+json' },
      cache: 'no-store'
    });
    if (response.status === 404) {
      setStatus('لسه مفيش إصدار رسمي منشور للتحديث.', 'info');
      return;
    }
    if (!response.ok) throw new Error(`GitHub HTTP ${response.status}`);
    const release = await response.json();
    const meta = readReleaseMetadata(release.body || '');
    const remoteCode = Number(meta.VERSION_CODE || 0);
    const currentCode = Number(window.AKHER_APP_VERSION?.code || 1);
    const apk = (release.assets || []).find(asset => asset.name === APK_ASSET_NAME);
    if (!apk || !remoteCode) throw new Error('بيانات الإصدار المنشور غير مكتملة.');
    latestRelease = { release, meta, apk };
    if (remoteCode <= currentCode) {
      setStatus(`تطبيقك محدث بالفعل — الإصدار ${window.AKHER_APP_VERSION?.name || '1.0.0'}.`, 'success');
      if (button) button.textContent = 'إعادة التحقق';
      return;
    }
    setStatus(`يتوفر إصدار جديد ${meta.VERSION_NAME || release.tag_name}. اضغط للتنزيل والتحقق ثم تثبيته بموافقتك.`, 'update');
    if (button) button.textContent = 'تحميل التحديث وتثبيته';
    if (button) button.onclick = () => downloadAndInstallUpdate();
    if (showToast && typeof window.showToast === 'function') window.showToast('في تحديث جديد متاح لآخر سيجارة');
  } catch (error) {
    console.error('[AkherUpdater]', error);
    setStatus('تعذر التحقق الآن. تأكد من اتصال الإنترنت وحاول مرة أخرى.', 'error');
    if (button) button.textContent = 'إعادة المحاولة';
  } finally {
    if (button) button.disabled = false;
  }
}

function bytesToHex(buffer) {
  return [...new Uint8Array(buffer)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

async function verifyDownloadedApk(path, expectedHash) {
  const result = await Filesystem.readFile({ path, directory: Directory.Cache });
  const base64 = typeof result.data === 'string' ? result.data : '';
  if (!base64) throw new Error('تعذر قراءة ملف التحديث للتحقق منه.');
  const binary = Uint8Array.from(atob(base64), char => char.charCodeAt(0));
  const digest = await crypto.subtle.digest('SHA-256', binary);
  const actual = bytesToHex(digest);
  if (actual.toLowerCase() !== expectedHash.toLowerCase()) {
    await Filesystem.deleteFile({ path, directory: Directory.Cache }).catch(() => {});
    throw new Error('فشل التحقق من سلامة ملف التحديث؛ تم إيقاف التثبيت.');
  }
}

async function downloadAndInstallUpdate() {
  if (updateBusy || !latestRelease) return;
  updateBusy = true;
  const button = byId('akher-update-button');
  if (button) { button.disabled = true; button.textContent = 'جاري تنزيل التحديث...'; }
  const filename = 'akher-segara-update.apk';
  try {
    const { meta, apk } = latestRelease;
    let expectedHash = meta.SHA256 || '';
    if (!expectedHash) {
      const shaAsset = (latestRelease.release.assets || []).find(asset => asset.name === SHA_ASSET_NAME);
      if (shaAsset) {
        const shaResponse = await fetch(shaAsset.browser_download_url, { cache: 'no-store' });
        if (shaResponse.ok) expectedHash = (await shaResponse.text()).trim().split(/\s+/)[0];
      }
    }
    if (!/^[a-f0-9]{64}$/i.test(expectedHash)) throw new Error('بصمة التحقق SHA-256 غير موجودة أو غير صالحة.');
    const target = await Filesystem.getUri({ directory: Directory.Cache, path: filename });
    setStatus('جاري تنزيل ملف التحديث...', 'info');
    await FileTransfer.downloadFile({ url: apk.browser_download_url, path: target.uri });
    setStatus('تم التنزيل. بنتحقق من سلامة الملف...', 'info');
    await verifyDownloadedApk(filename, expectedHash);
    setStatus('الملف سليم. سيتم فتح مُثبّت Android لإكمال التحديث بموافقتك.', 'success');
    await FileOpener.open({ filePath: target.uri, contentType: 'application/vnd.android.package-archive' });
  } catch (error) {
    console.error('[AkherUpdater]', error);
    setStatus(error?.message || 'فشل تنزيل التحديث أو فتح المثبّت.', 'error');
    if (button) button.textContent = 'إعادة المحاولة';
  } finally {
    updateBusy = false;
    if (button) button.disabled = false;
  }
}

window.addEventListener('DOMContentLoaded', () => {
  if (!Capacitor.isNativePlatform()) return;
  addUpdateCard();
  setTimeout(() => checkForUpdate(false), 1800);
});
