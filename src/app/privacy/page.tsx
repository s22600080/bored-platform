import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: '개인정보처리방침 · BORED?' };

const H = ({ children }: { children: React.ReactNode }) => (
  <h2 className="pt-4 text-base font-bold text-ink">{children}</h2>
);

export default function PrivacyPage() {
  return (
    <main className="paper-page mx-auto min-w-0 max-w-2xl px-5 py-6 text-ink sm:px-8 sm:py-10">
      <article className="surface space-y-3 rounded-3xl p-6 text-sm leading-relaxed sm:p-8">
        <p className="font-mono text-xs font-bold tracking-wider text-[#514759] uppercase">
          PRIVACY POLICY
        </p>
        <h1 className="text-3xl font-black text-ink sm:text-4xl">개인정보처리방침</h1>
        <p className="text-[#514759]">
          BORED? 웹사이트(bored-platform.vercel.app)와 안드로이드 앱에 적용됩니다. 시행일: 2026년 12월 25일
        </p>

        <H>모으는 정보</H>
        <p>
          BORED?는 이름, 이메일, 전화번호를 묻지 않습니다. 가입과 로그인이 없고, 광고와 이용 분석 도구를 쓰지 않습니다. &lsquo;앱과 웹 잇기&rsquo;를 직접 켰을 때만 아래의 정보를 잠근 채로 보관합니다.
        </p>

        <H>내 기기에 저장되는 것</H>
        <p>
          플레이 기록, 최고 점수, 즐겨찾기, 도장, 직접 쓴 글과 그림, 소리·진동·알림 설정은 사용하는 기기 안에 저장됩니다. 운영자는 이 내용을 볼 수 없습니다.
        </p>

        <H>앱과 웹 잇기를 켰을 때</H>
        <p>
          소리·진동 설정과 방 꾸미기를 뺀 기록을 기기에서 잠근 뒤(종단간 암호화) 서버에 보냅니다. 여는 열쇠는 보내지 않아서 운영자도 내용을 읽을 수 없습니다. 서버에는 잠긴 기록, 열쇠에서 만든 확인값의 해시, 저장 번호, 마지막으로 쓴 날짜가 남습니다. 한꺼번에 많이 만드는 것을 막으려고 인터넷 주소를 되돌릴 수 없는 값으로 바꿔 하루 동안 둡니다. &lsquo;끄기&rsquo;를 누르면 서버의 사본을 지우고, 400일 동안 열지 않아도 지웁니다.
        </p>

        <H>링크로 옮기기</H>
        <p>
          옮기기 링크를 만들면 기록이 링크 주소의 # 뒤에 담깁니다. 이 부분은 서버로 전송되지 않습니다. 다만 링크를 메신저로 보내면 그 메신저와 받은 사람은 내용을 볼 수 있습니다.
        </p>

        <H>안드로이드 앱의 권한</H>
        <ul className="list-disc space-y-1 pl-5 text-[#514759]">
          <li>인터넷: &lsquo;앱과 웹 잇기&rsquo;를 켰을 때 잠근 기록을 보내고 받는 데만 씁니다. 켜지 않으면 아무것도 보내지 않습니다.</li>
          <li>알림: 하루 한 번 도전 알림을 켰을 때만 묻습니다. 앱이나 휴대폰 설정에서 언제든 끌 수 있습니다.</li>
          <li>진동: 게임의 손맛을 위해 씁니다. 화면 위 버튼으로 끌 수 있습니다.</li>
          <li>부팅 확인: 휴대폰을 껐다 켠 뒤에도 켜 둔 알림을 다시 맞추기 위해 씁니다.</li>
          <li>휴대폰에서 구글 백업을 켜 두었다면 앱의 기록이 사용자의 구글 계정에 백업될 수 있습니다.</li>
        </ul>

        <H>웹사이트를 방문할 때</H>
        <p>
          웹사이트는 Vercel에서 제공됩니다. Vercel은 서비스 운영과 보안을 위해 접속 주소(IP)와 브라우저 종류 같은 접속 기록을 처리할 수 있습니다. 운영자는 이를 방문자 확인에 쓰지 않습니다.
        </p>

        <H>밖으로 나가는 링크</H>
        <p>유튜브와 위키백과 링크를 누르면 해당 사이트가 열리고, 그때부터는 그 사이트의 방침을 따릅니다.</p>

        <H>지우기</H>
        <p>나의 기록에서 &lsquo;기록 초기화&rsquo;를 누르거나, 앱을 삭제하거나, 브라우저의 사이트 데이터를 지우면 됩니다.</p>

        <H>어린이</H>
        <p>이름이나 연락처처럼 누구인지 알 수 있는 정보를 모으지 않으며, 어린이에게도 같습니다.</p>

        <H>문의</H>
        <p>
          <a
            className="text-[#5935ad] underline underline-offset-4 hover:text-[#5935ad]"
            href="https://github.com/s22600080/bored-platform/issues"
            target="_blank"
            rel="noreferrer"
          >
            GitHub 문의 게시판
          </a>
          에 남겨 주세요. 누구나 볼 수 있는 곳이니 개인정보는 적지 마세요.
        </p>
        <p className="text-[#514759]">내용이 바뀌면 이 화면에 새 시행일과 함께 알립니다.</p>
        <div className="pt-3">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-2xl border-2 border-ink bg-paper px-4 py-2 text-xs font-semibold text-ink hover:border-ink hover:text-ink"
          >
            ← 홈으로 돌아가기
          </Link>
        </div>
      </article>
    </main>
  );
}
