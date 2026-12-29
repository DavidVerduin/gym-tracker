package io.github.davidverduin.gymtracker

import android.os.Bundle
import com.getcapacitor.BridgeActivity

class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(TimerPlugin::class.java)
        registerPlugin(MusicPlugin::class.java)
        super.onCreate(savedInstanceState)
    }
}
