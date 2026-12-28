package de.orisian.apps.mycards;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;
import de.orisian.apps.mycards.display.BrightnessPlugin;
import de.orisian.apps.mycards.language.AppLanguagePlugin;
import de.orisian.apps.mycards.lockscreen.LockScreenPlugin;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AppLanguagePlugin.class);
        registerPlugin(BrightnessPlugin.class);
        registerPlugin(LockScreenPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
}
