package app.bored.play;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.widget.RemoteViews;

public class Widget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        m.updateAppWidget(ids, draw(c));
    }

    static void refresh(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        if (m == null) return; // 위젯이 없는 기기
        ComponentName me = new ComponentName(c, Widget.class);
        if (m.getAppWidgetIds(me).length > 0) m.updateAppWidget(me, draw(c));
    }

    private static RemoteViews draw(Context c) {
        Store s = Store.today(c);
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget);
        v.setTextViewText(R.id.run, String.valueOf(s.run));
        v.setTextViewText(R.id.state, s.done ? "오늘 도장을 찍었어요" : "오늘의 도전");
        v.setTextViewText(R.id.title, s.title.isEmpty() ? "눌러서 시작하기" : s.title);
        v.setOnClickPendingIntent(android.R.id.background, open(c, s.path(), 1));
        return v;
    }

    static PendingIntent open(Context c, String path, int code) {
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(Site.ORIGIN + path), c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(c, code, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
