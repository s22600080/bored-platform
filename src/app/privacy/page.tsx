import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: '개인정보처리방침 · BORED?' };

const H = ({ children }: { children: React.ReactNode }) => <h2 className="pt-3 text-lg font-bold text-white">{children}</h2>;

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-3 px-4 py-8 text-sm leading-relaxed text-slate-200">
      <h1 className="text-2xl font-bold text-white">개인정보처리방침</h1>
      <p>BORED? 웹사이트(bored-platform.vercel.app)와 안드로이드 앱에 적용됩니다. 시행일: 2026년 12월 25일</p>

      <H>모으는 정보</H>
      <p>BORED?는 개인정보를 모으지 않습니다. 가입과 로그인이 없고, 광고와 이용 분석 도구를 쓰지 않습니다.</p>

      <H>내 기기에 저장되는 것</H>
      <p>플레이 기록, 최고 점수, 즐겨찾기, 도장, 직접 쓴 글과 그림, 소리·진동·알림 설정은 사용하는 기기 안에만 저장됩니다. 운영자는 이 내용을 볼 수 없습니다.</p>

      <H>기록 옮기기</H>
      <p>옮기기 링크를 만들면 기록이 링크 주소의 # 뒤에 담깁니다. 이 부분은 서버로 전송되지 않습니다. 다만 링크를 메신저로 보내면 그 메신저와 받은 사람은 내용을 볼 수 있습니다.</p>

      <H>안드로이드 앱의 권한</H>
      <ul className="list-disc space-y-1 pl-5">
        <li>인터넷 권한을 쓰지 않습니다. 앱은 어떤 정보도 스스로 밖으로 보낼 수 없습니다.</li>
        <li>알림: 하루 한 번 도전 알림을 켰을 때만 묻습니다. 앱이나 휴대폰 설정에서 언제든 끌 수 있습니다.</li>
        <li>진동: 게임의 손맛을 위해 씁니다. 화면 위 버튼으로 끌 수 있습니다.</li>
        <li>부팅 확인: 휴대폰을 껐다 켠 뒤에도 켜 둔 알림을 다시 맞추기 위해 씁니다.</li>
        <li>휴대폰에서 구글 백업을 켜 두었다면 앱의 기록이 사용자의 구글 계정에 백업될 수 있습니다.</li>
      </ul>

      <H>웹사이트를 방문할 때</H>
      <p>웹사이트는 Vercel에서 제공됩니다. Vercel은 서비스 운영과 보안을 위해 접속 주소(IP)와 브라우저 종류 같은 접속 기록을 처리할 수 있습니다. 운영자는 이를 방문자 확인에 쓰지 않습니다.</p>

      <H>밖으로 나가는 링크</H>
      <p>유튜브와 위키백과 링크를 누르면 해당 사이트가 열리고, 그때부터는 그 사이트의 방침을 따릅니다.</p>

      <H>지우기</H>
      <p>나의 기록에서 &lsquo;기록 초기화&rsquo;를 누르거나, 앱을 삭제하거나, 브라우저의 사이트 데이터를 지우면 됩니다.</p>

      <H>어린이</H>
      <p>누구에게서도 개인정보를 모으지 않으므로 어린이의 정보도 모으지 않습니다.</p>

      <H>문의</H>
      <p><a className="underline" href="https://github.com/s22600080/bored-platform/issues" target="_blank" rel="noreferrer">GitHub 문의 게시판</a>에 남겨 주세요. 누구나 볼 수 있는 곳이니 개인정보는 적지 마세요.</p>
      <p>내용이 바뀌면 이 화면에 새 시행일과 함께 알립니다.</p>
      <p><Link href="/" className="inline-flex min-h-11 items-center underline">홈으로</Link></p>
    </main>
  );
}
